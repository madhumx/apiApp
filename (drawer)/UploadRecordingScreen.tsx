import { FontAwesome, Ionicons, MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useIsFocused } from '@react-navigation/native';
import axios from 'axios';
import { Audio } from 'expo-av';
import React, { useEffect, useState } from 'react';
import {
	Alert, FlatList,
	ImageBackground,
	ScrollView,
	StyleSheet,
	Text,
	TouchableOpacity,
	View
} from 'react-native';

export default function UploadRecordingScreen() {
	const [uploadedRecordings, setUploadedRecordings] = useState([]);
	const [sound, setSound] = useState(null);
	const [currentlyPlaying, setCurrentlyPlaying] = useState(null);
	const isFocused = useIsFocused();

	useEffect(() => {
		if (isFocused) {
			fetchUploadedRecordings();
		}
	}, [isFocused]);

	const fetchUploadedRecordings = async () => {
		const token = await AsyncStorage.getItem('token');
		if (!token) {
			alert('Token is required');
			return;
		}

		try {
			const response = await axios.get('http://youtIp/recordings/get-all-audio', {
				headers: {
					Authorization: `Bearer ${token}`,
				},
			});

			setUploadedRecordings(response.data.map(item => ({
				id: item._id,  // This should be unique from MongoDB
				name: item.filename,
				uri: `http://youtIp/uploads/${item.filename}`,
				date: new Date(item.createdAt).toLocaleString(),
				isUploaded: true
			})));
		} catch (e) {
			console.error('Failed to fetch uploaded recordings', e);
		}
	};
	

	async function playRecording(recordingItem) {
		try {
			if (sound) {
				await sound.unloadAsync();
			}

			if (currentlyPlaying === recordingItem.id) {
				setCurrentlyPlaying(null);
				return;
			}

			// Handle both local and remote URIs
			const playbackObject = { uri: recordingItem.uri };

			// If it's a local file path, prepend the file:// protocol
			if (recordingItem.uri.startsWith('/') ||
				(recordingItem.uri.startsWith('file:') && !recordingItem.isUploaded)) {
				playbackObject.uri = recordingItem.uri.startsWith('file:') ?
					recordingItem.uri :
					`file://${recordingItem.uri}`;
			}

			const { sound: newSound } = await Audio.Sound.createAsync(
				playbackObject,
				{ shouldPlay: true }
			);

			setSound(newSound);
			setCurrentlyPlaying(recordingItem.id);

			newSound.setOnPlaybackStatusUpdate((status) => {
				if (status.didJustFinish) {
					setCurrentlyPlaying(null);
				}
			});
		} catch (err) {
			console.error('Failed to play recording', err);
			Alert.alert('Error', 'Failed to play recording');
		}
	}


	const handleDelete = async (recordingItem) => {
		const token = await AsyncStorage.getItem('token');
		if (!token) {
			alert('Token is required');
			return;
		}

		try {
			const response = await axios.delete('http://youtIp/recordings/delete-audio', {
				data: {
					id: recordingItem.id
				},
				headers: {
					Authorization: `Bearer ${token}`,
				},
			});
			fetchUploadedRecordings();
		} catch (e) {
			console.error('Failed to fetch uploaded recordings', e);
		}
	};


	const formatName = (name) => {
		return name.replace('recording-', '').replace('.m4a', '').replace(/-/g, ':');
	};


	const renderUploadedRecordingItem = ({ item }) => (
		<View style={styles.recordingItem}>
			<View style={styles.recordingInfo}>
				<View style={styles.recordingIconContainer}>
					<MaterialIcons
						name={currentlyPlaying === item.id ? 'pause' : 'play-arrow'}
						size={24}
						color="#4A90E2"
					/>
					<Ionicons
						name="cloud-done"
						size={20}
						color="#4CAF50"
						style={styles.uploadStatusIcon}
					/>
				</View>
				<View style={styles.recordingDetails}>
					<Text style={styles.recordingName}>{formatName(item.name)}</Text>
					<Text style={styles.recordingDate}>{item.date}</Text>
				</View>
			</View>

			<View style={styles.recordingActions}>
				<TouchableOpacity
					style={[styles.actionButton]}
					onPress={() => playRecording(item)}
				>
					<MaterialIcons
						name={currentlyPlaying === item.id ? 'pause' : 'play-arrow'}
						size={20}
						color="#fff"
					/>
				</TouchableOpacity>

				<TouchableOpacity
					style={[styles.actionButton, styles.deleteButton]}
					onPress={() => handleDelete(item)}
				>
					<FontAwesome name="trash-o" size={18} color="#fff" />
				</TouchableOpacity>
			</View>
		</View>
	);


	return (
		<ImageBackground
			source={require('../../assets/images/wallpaper.jpg')}
			style={styles.container}
			blurRadius={2}
		>
			<ScrollView contentContainerStyle={styles.modalContent}>
				{uploadedRecordings.length === 0 ? (
					<View style={styles.emptySection}>
						<Text style={styles.emptySectionText}>No uploaded recordings yet</Text>
					</View>
				) : (
					<FlatList
						data={uploadedRecordings}
						renderItem={renderUploadedRecordingItem}
						keyExtractor={(item) => item.id}  // Already present, but ensure IDs are unique
						scrollEnabled={false}
					/>
				)}
			</ScrollView>
		</ImageBackground>
	);
}

const styles = StyleSheet.create({
	container: {
		flex: 1,
	},
	modalContent: {
		padding: 15,
	},
	recordingItem: {
		backgroundColor: '#fff',
		borderRadius: 10,
		padding: 15,
		marginBottom: 10,
		flexDirection: 'row',
		alignItems: 'center',
		justifyContent: 'space-between',
		elevation: 1,
		borderLeftWidth: 4,
		borderLeftColor: '#4A90E2',
	},
	recordingInfo: {
		flexDirection: 'row',
		alignItems: 'center',
		flex: 1,
	},
	recordingIconContainer: {
		position: 'relative',
		marginRight: 10,
	},
	uploadStatusIcon: {
		position: 'absolute',
		bottom: -5,
		right: -5,
		backgroundColor: '#fff',
		borderRadius: 10,
	},
	recordingDetails: {
		flex: 1,
	},
	recordingName: {
		fontSize: 16,
		fontWeight: '500',
		color: '#333',
	},
	recordingDate: {
		fontSize: 12,
		color: '#888',
		marginTop: 3,
	},
	recordingActions: {
		flexDirection: 'row',
		marginLeft: 10,
	},
	actionButton: {
		width: 36,
		height: 36,
		borderRadius: 18,
		backgroundColor: '#4A90E2',
		alignItems: 'center',
		justifyContent: 'center',
		marginLeft: 8,
	},
	shareButton: {
		backgroundColor: '#673AB7',
	},
	deleteButton: {
		backgroundColor: '#F44336',
	},	
	emptySection: {
		padding: 15,
		backgroundColor: '#f9f9f9',
		borderRadius: 8,
		marginBottom: 20,
		alignItems: 'center',
	},
	emptySectionText: {
		color: '#888',
		fontSize: 16,
	},
});