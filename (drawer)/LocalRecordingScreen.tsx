import { AntDesign, Entypo, FontAwesome, MaterialIcons } from '@expo/vector-icons';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useIsFocused } from '@react-navigation/native';
import axios from 'axios';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import React, { useEffect, useState } from 'react';
import {
	ActivityIndicator, Alert, FlatList,
	ImageBackground,
	ScrollView,
	StyleSheet,
	Text,
	TouchableOpacity,
	View
} from 'react-native';

export default function LocalRecordingScreen() {
	const [recordings, setRecordings] = useState([]);
	const [sound, setSound] = useState(null);
	const [currentlyPlaying, setCurrentlyPlaying] = useState(null);
	const [isUploading, setIsUploading] = useState(false);
	const [uploadStatus, setUploadStatus] = useState({});
	const isFocused = useIsFocused();


	useEffect(() => {
		if (isFocused) {
			loadRecordings();
		}
	}, [isFocused]);

	async function loadRecordings() {
		try {
			const directory = `${FileSystem.documentDirectory}Recordings`;
			const dirInfo = await FileSystem.getInfoAsync(directory);

			if (!dirInfo.exists) {
				return;
			}

			const files = await FileSystem.readDirectoryAsync(directory);
			const filesWithInfo = await Promise.all(
				files.map(async (file) => {
					const fileInfo = await FileSystem.getInfoAsync(`${directory}/${file}`);
					return {
						name: file,
						uri: `${directory}/${file}`,
						time: fileInfo.modificationTime,
					};
				})
			);

			const sortedFiles = filesWithInfo.sort((a, b) => b.time - a.time);

			const recordingsList = sortedFiles.map((file, index) => ({
				id: `${file.name}-${file.time}-${index}`,  // More unique ID
				name: file.name,
				uri: file.uri,
				isPlaying: false,
				date: new Date(file.time).toLocaleString(),
				isUploaded: false
			}));

			setRecordings(recordingsList);
		} catch (err) {
			console.error('Failed to load recordings', err);
		}
	}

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

	async function deleteRecording(recordingItem) {
		try {
			await FileSystem.deleteAsync(recordingItem.uri);
			setRecordings(recordings.filter(item => item.id !== recordingItem.id));
			setUploadStatus(prev => {
				const newStatus = { ...prev };
				delete newStatus[recordingItem.id];
				return newStatus;
			});
		} catch (err) {
			console.error('Failed to delete recording', err);
			Alert.alert('Error', 'Failed to delete recording');
		}
	}

	const getMimeType = (uri) => {
		const extension = uri.split('.').pop().toLowerCase();

		switch (extension) {
			case 'm4a':
				return 'audio/m4a';
			case 'mp3':
				return 'audio/mpeg';
			case 'wav':
				return 'audio/wav';
			default:
				return 'application/octet-stream';
		}
	};

	const uploadRecording = async (recordingItem) => {
		setIsUploading(true);

		const token = await AsyncStorage.getItem('token');
		if (!token) {
			alert('Token is required');
			return;
		}
		try {
			setUploadStatus(prev => ({ ...prev, [recordingItem.id]: 'uploading' }));

			const fileUri = recordingItem.uri;
			const fileInfo = await FileSystem.getInfoAsync(fileUri);

			if (!fileInfo.exists) {
				console.error('File does not exist:', fileUri);
				return;
			}

			const fileType = getMimeType(fileUri);
			const fileName = recordingItem.name || fileUri.split('/').pop();

			const formData = new FormData();
			formData.append('audio', {
				uri: fileUri,
				name: fileName,
				type: fileType,
			});

			const response = await axios.post('http://youtIp/recordings/upload-audio', formData, {
				headers: {
					'Content-Type': 'multipart/form-data',
					Authorization: `Bearer ${token}`,
				},
			});

			setIsUploading(false);
			setUploadStatus(prev => ({ ...prev, [recordingItem.id]: 'uploaded' }));
			alert('Audio Uploaded Successfully');
		} catch (error) {
			console.error('❌ Upload failed:', error.response?.data || error.message);
			setUploadStatus(prev => ({ ...prev, [recordingItem.id]: 'failed' }));
			setIsUploading(false);
		}
	};

	async function shareRecording(recordingItem) {
		try {
			if (!(await Sharing.isAvailableAsync())) {
				Alert.alert('Sharing not available on this platform');
				return;
			}

			await Sharing.shareAsync(recordingItem.uri, {
				mimeType: 'audio/m4a',
				dialogTitle: 'Share Audio Recording',
				UTI: 'public.audio'
			});
		} catch (err) {
			console.error('Failed to share recording', err);
			Alert.alert('Error', 'Failed to share recording');
		}
	}

	const formatName = (name) => {
		return name.replace('recording-', '').replace('.m4a', '').replace(/-/g, ':');
	};

	const renderRecordingItem = ({ item }) => (
		<View style={styles.recordingItem}>
			<View style={styles.recordingInfo}>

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
					style={[styles.actionButton, styles.shareButton]}
					onPress={() => shareRecording(item)}
				>
					<Entypo name="share" size={18} color="#fff" />
				</TouchableOpacity>

				<TouchableOpacity
					style={[styles.actionButton, styles.deleteButton]}
					onPress={() => deleteRecording(item)}
				>
					<FontAwesome name="trash-o" size={18} color="#fff" />
				</TouchableOpacity>

				<TouchableOpacity
					style={[styles.actionButton, styles.uploadButton]}
					onPress={() => uploadRecording(item)}
					disabled={isUploading}
				>
					{isUploading && uploadStatus[item.id] === 'uploading' ? (
						<ActivityIndicator color="#fff" size="small" />
					) : (
						<AntDesign name="upload" size={18} color="#fff" />
					)}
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
				{recordings.length === 0 ? (
					<View style={styles.emptySection}>
						<Text style={styles.emptySectionText}>No local recordings yet</Text>
					</View>
				) : (
					<FlatList
						data={recordings}
						renderItem={renderRecordingItem}
						keyExtractor={(item) => item.id}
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
	uploadButton: {
		backgroundColor: '#FF9800',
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