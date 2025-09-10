import { FontAwesome, MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useIsFocused } from '@react-navigation/native';
import axios from 'axios';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import * as MediaLibrary from 'expo-media-library';
import React, { useEffect, useState } from 'react';
import {
    Alert,
    ImageBackground,
    Linking,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';

export default function index() {
	const [recording, setRecording] = useState(null);
	const [isRecording, setIsRecording] = useState(false);
	const [hasAudioPermission, setHasAudioPermission] = useState(null);
	const [hasMediaPermission, setHasMediaPermission] = useState(null);
	const [textContent, setTextContent] = useState("");
	const isFocused = useIsFocused();

	useEffect(() => {
		if (isFocused) {
			getNotes();
		}
	}, [isFocused]);

	const getNotes = async () => {
		const token = await AsyncStorage.getItem('token');
		if (!token) {
			alert('Token is required');
			return;
		}

		try {
			const response = await axios.get('http://youtIp/recordings/notes', {
				headers: {
					Authorization: `Bearer ${token}`,
				},
			});
			setTextContent(response.data.notes)
		} catch (e) {
			Alert.alert('Error', 'Unable to Get Notes');
		}
	};



	useEffect(() => {
		if (isFocused) {
			(async () => {
				const audioPermission = await Audio.requestPermissionsAsync();
				setHasAudioPermission(audioPermission.status === 'granted');

				const mediaPermission = await MediaLibrary.requestPermissionsAsync();
				setHasMediaPermission(mediaPermission.status === 'granted');

				if (mediaPermission.status !== 'granted') {
					Alert.alert(
						'Permission Required',
						'Please grant media library permission to save recordings.',
						[
							{
								text: 'Open Settings',
								onPress: () => {
									Linking.openSettings();
								},
							},
							{ text: 'Cancel', style: 'cancel' },
						]
					);
				}

			})();

		}
	}, [isFocused]);


	async function startRecording() {
		try {
			if (!hasAudioPermission || !hasMediaPermission) {
				Alert.alert(
					'Permission required',
					'Please enable microphone and media permissions in settings'
				);
				return;
			}

			await Audio.setAudioModeAsync({
				allowsRecordingIOS: true,
				playsInSilentModeIOS: true,
			});

			const { recording: newRecording } = await Audio.Recording.createAsync(
				Audio.RecordingOptionsPresets.HIGH_QUALITY
			);

			setRecording(newRecording);
			setIsRecording(true);
		} catch (err) {
			console.error('Failed to start recording', err);
			Alert.alert('Error', 'Failed to start recording');
		}
	}

	async function stopRecording() {
		try {
			setIsRecording(false);
			await recording.stopAndUnloadAsync();
			const uri = recording.getURI();

			await saveRecording(uri);
			setRecording(null);
		} catch (err) {
			console.error('Failed to stop recording', err);
			Alert.alert('Error', 'Failed to stop recording');
		}
	}

	async function saveRecording(uri) {
		try {
			const directory = `${FileSystem.documentDirectory}Recordings`;
			await FileSystem.makeDirectoryAsync(directory, { intermediates: true });

			const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
			const filename = `recording-${timestamp}.m4a`;
			const newUri = `${directory}/${filename}`;

			await FileSystem.moveAsync({
				from: uri,
				to: newUri,
			});

			if (hasMediaPermission) {
				const asset = await MediaLibrary.createAssetAsync(newUri);
				if (Platform.OS === 'ios') {
					await MediaLibrary.createAlbumAsync('Recordings', asset, false);
				}
			}
		} catch (err) {
			console.error('Failed to save recording', err);
			Alert.alert('Error', 'Failed to save recording');
		}
	}


	return (
		<ImageBackground
			source={require('../../assets/images/wallpaper.jpg')}
			style={styles.container}
			blurRadius={2}
		>
			<View style={styles.textContainer}>
				<ScrollView contentContainerStyle={styles.textContent}>
					<Text style={styles.textHeader}>Important Notes</Text>
					<Text style={styles.text}>
						{textContent && textContent.split('\n').map((paragraph, index) => (
							<React.Fragment key={index}>
								{paragraph}
								{'\n'}
							</React.Fragment>
						))}
					</Text>
				</ScrollView>
			</View>

			<View style={styles.recordingContainer}>
				<TouchableOpacity
					style={[styles.recordButton, isRecording && styles.recordingButton]}
					onPress={isRecording ? stopRecording : startRecording}
				>
					<View style={styles.recordButtonInner}>
						{isRecording ? (
							<MaterialIcons name="stop" size={32} color="#fff" />
						) : (
							<FontAwesome name="microphone" size={32} color="#fff" />
						)}
					</View>
				</TouchableOpacity>

				<Text style={styles.status}>
					{isRecording ? 'Recording...' : 'Press the mic to start recording'}
				</Text>
			</View>
		</ImageBackground>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
	},
	textContainer: {
		padding: 25,
		height: '65%',
		backgroundColor: '#fff',
		marginBottom: 10,
		marginHorizontal: 20,
		marginTop: 30,
		borderRadius: 15,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 5 },
		shadowOpacity: 0.1,
		shadowRadius: 10,
		elevation: 5,
		borderWidth: 1,
		borderColor: '#f0f0f0',
	},
	textContent: {
		paddingBottom: 10,
	},
	text: {
		fontSize: 18,
		lineHeight: 28,
		color: '#333',
		textAlign: 'justify',
		fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
	},
	textHeader: {
		fontSize: 22,
		fontWeight: 'bold',
		color: '#2c3e50',
		marginBottom: 15,
		borderBottomWidth: 2,
		borderBottomColor: '#4A90E2',
		paddingBottom: 5,
		fontFamily: Platform.OS === 'ios' ? 'Georgia' : 'serif',
	},
	recordingContainer: {
		backgroundColor: 'rgba(0, 0, 0, 0.55)',
		alignItems: 'center',
		flex: 1,
		justifyContent: 'center',
		gap: 15,
		height: '35%',
		borderTopLeftRadius: 30,
		borderTopRightRadius: 30
	},
	recordButton: {
		width: 80,
		height: 80,
		borderRadius: 40,
		backgroundColor: '#4CAF50',
		alignItems: 'center',
		justifyContent: 'center',
		elevation: 5,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.3,
		shadowRadius: 3,
	},
	recordButtonInner: {
		width: 70,
		height: 70,
		borderRadius: 35,
		backgroundColor: 'rgba(0,0,0,0.2)',
		alignItems: 'center',
		justifyContent: 'center',
	},
	recordingButton: {
		backgroundColor: '#F44336',
	},
	status: {
		marginBottom: 15,
		fontSize: 16,
		color: 'rgba(255,255,255,0.8)',
		textAlign: 'center',
	},
});