import AsyncStorage from '@react-native-async-storage/async-storage';
import { useIsFocused } from '@react-navigation/native';
import axios from 'axios';
import { Audio } from 'expo-av';
import * as FileSystem from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import React, { useEffect, useState } from 'react';
import {
    ActivityIndicator,
    Alert,
    FlatList,
    Modal,
    Platform,
    Pressable,
    StyleSheet,
    Text,
    TouchableOpacity,
    View
} from 'react-native';
import Icon from 'react-native-vector-icons/MaterialIcons';

const AllUsersScreen = () => {
	const [users, setUsers] = useState([]);
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState(null);
	const [expandedUserId, setExpandedUserId] = useState(null);
	const [userRecordings, setUserRecordings] = useState({});
	const [loadingRecordings, setLoadingRecordings] = useState(false);
	const [sound, setSound] = useState(null);
	const [isPlaying, setIsPlaying] = useState(false);
	const [currentPlayingId, setCurrentPlayingId] = useState(null);
	const [recordingModalVisible, setRecordingModalVisible] = useState(false);
	const [userActionModalVisible, setUserActionModalVisible] = useState(false);
	const [selectedRecording, setSelectedRecording] = useState(null);
	const [selectedUser, setSelectedUser] = useState(null);
	const isFocused = useIsFocused();

	useEffect(() => {
		if (isFocused) {
			getAllUsers();
			return () => {
				if (sound) {
					sound.unloadAsync();
				}
			};
		}
	}, [isFocused]);

	const getAllUsers = async () => {
		const token = await AsyncStorage.getItem('token');
		if (!token) {
			Alert.alert('Error', 'Authentication token not found');
			setError('Authentication token not found');
			setLoading(false);
			return;
		}

		try {
			setLoading(true);
			const response = await axios.get('http://youtIp/recordings/all-users', {
				headers: {
					Authorization: `Bearer ${token}`,
				},
			});

			if (response.data && response.data.users) {
				setUsers(response.data.users);
			} else {
				setError('No users found');
			}
		} catch (e) {
			console.error('Fetch error:', e);
			setError('Unable to fetch users');
			Alert.alert('Error', 'Unable to fetch users');
		} finally {
			setLoading(false);
		}
	};

	const getAudios = async (userId) => {
		const token = await AsyncStorage.getItem('token');
		if (!token) {
			Alert.alert('Error', 'Authentication token not found');
			return;
		}

		try {
			setLoadingRecordings(true);
			const response = await axios.get(
				`http://youtIp/recordings/all_recordings_by_user?userId=${userId}`,
				{
					headers: {
						Authorization: `Bearer ${token}`,
					},
				}
			);

			if (response.data && response.data.recordings) {
				setUserRecordings(prev => ({
					...prev,
					[userId]: response.data.recordings.map(rec => ({
						...rec,
						uri: `http://youtIp/uploads/${rec.filename}`
					}))
				}));
				setExpandedUserId(userId);
			} else {
				Alert.alert('Info', 'No recordings found for this user');
			}
		} catch (e) {
			console.error('Fetch error:', e);
			Alert.alert('Error', 'Unable to fetch recordings');
		} finally {
			setLoadingRecordings(false);
		}
	};

	const toggleUserDropdown = (userId) => {
		if (expandedUserId === userId) {
			setExpandedUserId(null);
		} else {
			getAudios(userId);
		}
	};

	const openUserActions = (user) => {
		setSelectedUser(user);
		setUserActionModalVisible(true);
	};

	const handleApproveUser = async (selectedUser) => {
		try {
			const token = await AsyncStorage.getItem('token');
			if (!token) {
				Alert.alert('Error', 'Authentication token not found');
				return;
			}

			await axios.post('http://youtIp/user/approve-user',
				{ userId: selectedUser._id },
				{
					headers: {
						Authorization: `Bearer ${token}`,
					},
				}
			);

			setUsers(users.map(user =>
				user._id === selectedUser._id ? { ...user, isApproved: true } : user
			));

			Alert.alert('Success', 'User approved successfully');
		} catch (error) {
			console.error('Approve error:', error);
			Alert.alert('Error', 'Failed to approve user');
		} finally {
			setUserActionModalVisible(false);
		}
	};

	const handleBlockUser = async (selectedUser) => {
		try {
			const token = await AsyncStorage.getItem('token');
			if (!token) {
				Alert.alert('Error', 'Authentication token not found');
				return;
			}

			await axios.post('http://youtIp/user/block-user',
				{ userId: selectedUser._id },
				{
					headers: {
						Authorization: `Bearer ${token}`,
					},
				}
			);

			// Update local state
			setUsers(users.map(user =>
				user._id === selectedUser._id ? { ...user, isBlocked: true } : user
			));

			Alert.alert('Success', 'User blocked successfully');
		} catch (error) {
			console.error('Block error:', error);
			Alert.alert('Error', 'Failed to block user');
		} finally {
			setUserActionModalVisible(false);
		}
	};


	const handleUnBlockUser = async (selectedUser) => {
		try {
			const token = await AsyncStorage.getItem('token');
			if (!token) {
				Alert.alert('Error', 'Authentication token not found');
				return;
			}

			await axios.post('http://youtIp/user/unblock-user',
				{ userId: selectedUser._id },
				{
					headers: {
						Authorization: `Bearer ${token}`,
					},
				}
			);

			// Update local state
			setUsers(users.map(user =>
				user._id === selectedUser._id ? { ...user, isBlocked: false } : user
			));

			Alert.alert('Success', 'User blocked successfully');
		} catch (error) {
			console.error('Block error:', error);
			Alert.alert('Error', 'Failed to block user');
		} finally {
			setUserActionModalVisible(false);
		}
	};


	const handleDeleteUser = async (selectedUser) => {
		try {
			const token = await AsyncStorage.getItem('token');
			if (!token) {
				Alert.alert('Error', 'Authentication token not found');
				return;
			}

			await axios.delete(`http://youtIp/user/delete-user/${selectedUser._id}`, {
				headers: {
					Authorization: `Bearer ${token}`,
				},
			});

			// Update local state
			setUsers(users.filter(user => user._id !== selectedUser._id));

			Alert.alert('Success', 'User deleted successfully');
		} catch (error) {
			console.error('Delete error:', error);
			Alert.alert('Error', 'Failed to delete user');
		} finally {
			setUserActionModalVisible(false);
		}
	};

	const playAudio = async (recording) => {
		try {
			if (sound) {
				await sound.unloadAsync();
			}

			if (currentPlayingId === recording._id && isPlaying) {
				await sound.pauseAsync();
				setIsPlaying(false);
				return;
			}

			const { sound: newSound } = await Audio.Sound.createAsync(
				{ uri: recording.uri },
				{ shouldPlay: true }
			);
			setSound(newSound);
			setCurrentPlayingId(recording._id);
			setIsPlaying(true);

			newSound.setOnPlaybackStatusUpdate((status) => {
				if (status.didJustFinish) {
					setIsPlaying(false);
					setCurrentPlayingId(null);
				}
			});
		} catch (error) {
			console.error('Error playing audio:', error);
			Alert.alert('Error', 'Could not play the audio');
		}
	};

	const pauseAudio = async () => {
		if (sound) {
			await sound.pauseAsync();
			setIsPlaying(false);
		}
	};

	const downloadAudio = async (recording) => {
		try {
			const filename = recording.filename;
			const fileUri = `${FileSystem.documentDirectory}${filename}`;

			const downloadResumable = FileSystem.createDownloadResumable(
				recording.uri,
				fileUri,
				{},
				(downloadProgress) => {
					const progress = downloadProgress.totalBytesWritten / downloadProgress.totalBytesExpectedToWrite;
					console.log(`Download progress: ${progress * 100}%`);
				}
			);

			const { uri } = await downloadResumable.downloadAsync();

			if (Platform.OS === 'android') {
				const permissions = await FileSystem.StorageAccessFramework.requestDirectoryPermissionsAsync(
					'content://com.android.externalstorage.documents/document/primary:Download'
				);

				if (permissions.granted) {
					const base64 = await FileSystem.readAsStringAsync(uri, { encoding: FileSystem.EncodingType.Base64 });
					await FileSystem.StorageAccessFramework.createFileAsync(
						permissions.directoryUri,
						filename,
						'audio/mpeg'
					).then(async (newUri) => {
						await FileSystem.writeAsStringAsync(newUri, base64, {
							encoding: FileSystem.EncodingType.Base64,
						});
						Alert.alert('✅ Success', `Audio saved to Downloads folder!`);
					});
				} else {
					Alert.alert('❌ Error', 'Permission to access Downloads folder was denied.');
				}
			}
			else {
				const canShare = await Sharing.isAvailableAsync();
				if (canShare) {
					await Sharing.shareAsync(uri, {
						dialogTitle: 'Save Audio File',
						UTI: 'public.audio',
					});
				} else {
					Alert.alert('ℹ️ Info', 'Audio downloaded to app storage. Use Files app to move it.');
				}
			}
		} catch (error) {
			console.error('Download error:', error);
			Alert.alert('❌ Error', 'Failed to download audio: ' + error.message);
		}
	};

	const shareAudio = async (recording) => {
		try {
			const fileUri = FileSystem.documentDirectory + recording.filename;
			const downloadResumable = FileSystem.createDownloadResumable(
				recording.uri,
				fileUri
			);

			const { uri } = await downloadResumable.downloadAsync();

			if (!(await Sharing.isAvailableAsync())) {
				Alert.alert('Sharing not available on this platform');
				return;
			}

			await Sharing.shareAsync(uri);
		} catch (error) {
			console.error('Share error:', error);
			Alert.alert('Error', 'Failed to share audio');
		}
	};

	const deleteAudio = async (recording) => {
		try {
			const token = await AsyncStorage.getItem('token');
			if (!token) {
				Alert.alert('Error', 'Authentication token not found');
				return;
			}

			await axios.delete(`http://youtIp/recordings/delete-recording/${recording._id}`, {
				headers: {
					Authorization: `Bearer ${token}`,
				},
			});

			setUserRecordings(prev => {
				const updated = { ...prev };
				Object.keys(updated).forEach(userId => {
					updated[userId] = updated[userId].filter(r => r._id !== recording._id);
				});
				return updated;
			});

			Alert.alert('Success', 'Recording deleted successfully');
		} catch (error) {
			console.error('Delete error:', error);
			Alert.alert('Error', 'Failed to delete recording');
		} finally {
			setRecordingModalVisible(false);
		}
	};

	const openRecordingOptions = (recording) => {
		setSelectedRecording(recording);
		setRecordingModalVisible(true);
	};

	const renderRecordingItem = ({ item }) => (
		<View style={styles.recordingItem}>
			<TouchableOpacity
				onPress={() => currentPlayingId === item._id && isPlaying ? pauseAudio(item) : playAudio(item)}
			>
				<Icon
					name={currentPlayingId === item._id && isPlaying ? 'pause' : 'play-arrow'}
					size={24}
					color="#555"
				/>
			</TouchableOpacity>

			<View style={styles.recordingDetails}>
				<Text style={styles.recordingFilename}>{item.filename}</Text>
				<Text style={styles.recordingDate}>
					{new Date(item.createdAt).toLocaleString()}
				</Text>
			</View>

			<TouchableOpacity onPress={() => openRecordingOptions(item)}>
				<Icon name="more-vert" size={24} color="#555" />
			</TouchableOpacity>
		</View>
	);

	const renderUserItem = ({ item }) => (
		<View style={styles.userCard}>
			<View style={styles.userHeader}>
				<TouchableOpacity
					style={styles.userInfoContainer}
					onPress={() => toggleUserDropdown(item._id)}
				>
					<View style={styles.userInfo}>
						<Text style={styles.username}>{item.username}</Text>
						<Text style={styles.email}>{item.email}</Text>
					</View>
				</TouchableOpacity>

				<TouchableOpacity onPress={() => openUserActions(item)}>
					<Icon name="more-vert" size={24} color="#666" />
				</TouchableOpacity>
			</View>

			{expandedUserId === item._id && (
				<View style={styles.recordingsContainer}>
					{loadingRecordings && !userRecordings[item._id] ? (
						<ActivityIndicator size="small" color="#0000ff" />
					) : userRecordings[item._id] ? (
						<FlatList
							data={userRecordings[item._id]}
							renderItem={renderRecordingItem}
							keyExtractor={(recording) => recording._id}
							ItemSeparatorComponent={() => <View style={styles.separator} />}
						/>
					) : (
						<Text style={styles.noRecordingsText}>No recordings found</Text>
					)}
				</View>
			)}
		</View>
	);

	if (loading) {
		return (
			<View style={styles.center}>
				<ActivityIndicator size="large" color="#0000ff" />
			</View>
		);
	}

	if (error) {
		return (
			<View style={styles.center}>
				<Text style={styles.errorText}>{error}</Text>
			</View>
		);
	}

	return (
		<View style={styles.container}>
			<Text style={styles.header}>All Users ({users.length})</Text>
			<FlatList
				data={users}
				renderItem={renderUserItem}
				keyExtractor={(item) => item._id}
				contentContainerStyle={styles.listContent}
				ListEmptyComponent={
					<Text style={styles.emptyText}>No users found</Text>
				}
			/>

			{/* Recording Options Modal */}
			<Modal
				animationType="fade"
				transparent={true}
				visible={recordingModalVisible}
				onRequestClose={() => setRecordingModalVisible(false)}
			>
				<Pressable style={styles.modalOverlay} onPress={() => setRecordingModalVisible(false)}>
					<View style={styles.modalView}>
						<TouchableOpacity
							style={styles.modalOption}
							onPress={() => {
								shareAudio(selectedRecording);
								setRecordingModalVisible(false);
							}}
						>
							<Icon name="share" size={20} color="#555" />
							<Text style={styles.modalOptionText}>Share</Text>
						</TouchableOpacity>

						<TouchableOpacity
							style={styles.modalOption}
							onPress={() => {
								downloadAudio(selectedRecording);
								setRecordingModalVisible(false);
							}}
						>
							<Icon name="file-download" size={20} color="#555" />
							<Text style={styles.modalOptionText}>Download</Text>
						</TouchableOpacity>

						<TouchableOpacity
							style={styles.modalOption}
							onPress={() => {
								deleteAudio(selectedRecording);
							}}
						>
							<Icon name="delete" size={20} color="#ff4444" />
							<Text style={[styles.modalOptionText, { color: '#ff4444' }]}>Delete</Text>
						</TouchableOpacity>
					</View>
				</Pressable>
			</Modal>

			{/* User Actions Modal */}
			<Modal
				animationType="fade"
				transparent={true}
				visible={userActionModalVisible}
				onRequestClose={() => setUserActionModalVisible(false)}
			>
				<Pressable style={styles.modalOverlay} onPress={() => setUserActionModalVisible(false)}>
					<View style={styles.modalView}>
						<TouchableOpacity
							style={styles.modalOption}
							onPress={() => {
								toggleUserDropdown(selectedUser._id);
								setUserActionModalVisible(false);
							}}
						>
							<Icon name="audiotrack" size={20} color="#555" />
							<Text style={styles.modalOptionText}>View Recordings</Text>
						</TouchableOpacity>

						{!selectedUser?.isApproved && (
							<TouchableOpacity
								style={styles.modalOption}
								onPress={()=>handleApproveUser(selectedUser)}
							>
								<Icon name="check-circle" size={20} color="#555" />
								<Text style={styles.modalOptionText}>Approve User</Text>
							</TouchableOpacity>
						)}

						{!selectedUser?.isBlocked ? (
							<TouchableOpacity
								style={styles.modalOption}
								onPress={()=>handleBlockUser(selectedUser)}
							>
								<Icon name="block" size={20} color="#ff4444" />
								<Text style={[styles.modalOptionText, { color: '#ff4444' }]}>Block User</Text>
							</TouchableOpacity>
						) : (
							<TouchableOpacity
								style={styles.modalOption}
								onPress={()=>handleUnBlockUser(selectedUser)}
							>
								<Icon name="check-circle" size={20} color="#4CAF50" />
								<Text style={[styles.modalOptionText, { color: '#4CAF50' }]}>Unblock User</Text>
							</TouchableOpacity>
						)}

						<TouchableOpacity
							style={styles.modalOption}
							onPress={()=>handleDeleteUser(selectedUser)}
						>
							<Icon name="delete-forever" size={20} color="#ff4444" />
							<Text style={[styles.modalOptionText, { color: '#ff4444' }]}>Delete User</Text>
						</TouchableOpacity>
					</View>
				</Pressable>
			</Modal>
		</View>
	);
};

const styles = StyleSheet.create({
	container: {
		flex: 1,
		padding: 16,
		backgroundColor: '#f5f5f5',
	},
	center: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
	},
	header: {
		fontSize: 24,
		fontWeight: 'bold',
		marginBottom: 16,
		color: '#333',
	},
	listContent: {
		paddingBottom: 16,
	},
	userCard: {
		backgroundColor: 'white',
		borderRadius: 8,
		overflow: 'hidden',
		marginBottom: 12,
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.1,
		shadowRadius: 4,
		elevation: 2,
	},
	userHeader: {
		flexDirection: 'row',
		justifyContent: 'space-between',
		alignItems: 'center',
		padding: 16,
	},
	userInfoContainer: {
		flex: 1,
		flexDirection: 'row',
		alignItems: 'center',
	},
	userInfo: {
		flex: 1,
	},
	username: {
		fontSize: 18,
		fontWeight: 'bold',
		marginBottom: 4,
	},
	email: {
		fontSize: 14,
		color: '#666',
	},
	recordingsContainer: {
		paddingHorizontal: 16,
		paddingBottom: 16,
	},
	recordingItem: {
		flexDirection: 'row',
		alignItems: 'center',
		paddingVertical: 12,
		justifyContent: 'space-between',
	},
	recordingDetails: {
		marginLeft: 12,
		flex: 1,
	},
	recordingFilename: {
		fontSize: 14,
		color: '#333',
	},
	recordingDate: {
		fontSize: 12,
		color: '#999',
		marginTop: 4,
	},
	separator: {
		height: 1,
		backgroundColor: '#eee',
	},
	noRecordingsText: {
		textAlign: 'center',
		color: '#999',
		paddingVertical: 12,
	},
	errorText: {
		color: 'red',
		fontSize: 16,
	},
	emptyText: {
		textAlign: 'center',
		marginTop: 20,
		fontSize: 16,
		color: '#666',
	},
	modalOverlay: {
		flex: 1,
		justifyContent: 'center',
		alignItems: 'center',
		backgroundColor: 'rgba(0,0,0,0.5)',
	},
	modalView: {
		backgroundColor: 'white',
		borderRadius: 10,
		padding: 20,
		width: '80%',
	},
	modalOption: {
		flexDirection: 'row',
		alignItems: 'center',
		paddingVertical: 15,
		borderBottomWidth: 1,
		borderBottomColor: '#eee',
	},
	modalOptionText: {
		marginLeft: 15,
		fontSize: 16,
	},
	statusIndicator: {
		width: 10,
		height: 10,
		borderRadius: 5,
		marginRight: 5,
	},
});

export default AllUsersScreen;