import AsyncStorage from '@react-native-async-storage/async-storage';
import { useIsFocused } from '@react-navigation/native';
import axios from 'axios';

import React, { useEffect, useState } from 'react';
import {
    Alert,
    KeyboardAvoidingView,
    Platform,
    ScrollView,
    StyleSheet,
    Text,
    TextInput,
    TouchableOpacity,
    View
} from 'react-native';

const AdminParagraphInputScreen = () => {
	const [paragraph, setParagraph] = useState('');
	const [paragraphId, setParagraphId] = useState('');
	const [isSubmitting, setIsSubmitting] = useState(false);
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
			setParagraph(response.data.notes);
			setParagraphId(response.data._id)
		} catch (e) {
			Alert.alert('Error', 'Unable to Get Notes');
		}
	};




	const updateNotes = async () => {
		const token = await AsyncStorage.getItem('token');
		if (!token) {
			alert('Token is required');
			return;
		}

		try {
			const response = await axios.put('http://youtIp/recordings/update-notes', {
				text: paragraph, noteId: paragraphId
			}, {
				headers: {
					Authorization: `Bearer ${token}`,
				},
			});
			alert("Update Successfull")
			getNotes();
		} catch (e) {
			Alert.alert('Error', 'Unable to Get Notes');
		}
	};





	return (
		<KeyboardAvoidingView
			behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
			style={styles.container}
		>
			<ScrollView contentContainerStyle={styles.scrollContainer}>
				<View style={styles.inputContainer}>
					<Text style={styles.label}>Enter Paragraph:</Text>
					<TextInput
						style={styles.input}
						multiline
						numberOfLines={10}
						placeholder="Type your paragraph here..."
						placeholderTextColor="#999"
						value={paragraph}
						onChangeText={setParagraph}
						textAlignVertical="top"
					/>
				</View>
			</ScrollView>

			<View style={styles.buttonContainer}>
				<TouchableOpacity
					style={[styles.button, isSubmitting && styles.buttonDisabled]}
					onPress={updateNotes}
					disabled={isSubmitting}
				>
					{isSubmitting ? (
						<ActivityIndicator color="#fff" />
					) : (
						<Text style={styles.buttonText}>Save Paragraph</Text>
					)}
				</TouchableOpacity>
			</View>
		</KeyboardAvoidingView>
	);
};

const styles = StyleSheet.create({
	container: {
		flex: 1,
		backgroundColor: '#f5f5f5',
		padding: 20,
	},
	scrollContainer: {
		flexGrow: 1,
	},
	inputContainer: {
		flex: 1,
	},
	label: {
		fontSize: 16,
		fontWeight: '600',
		marginBottom: 10,
		color: '#333',
	},
	input: {
		flex: 1,
		backgroundColor: '#fff',
		borderWidth: 1,
		borderColor: '#ddd',
		borderRadius: 8,
		padding: 15,
		fontSize: 16,
		lineHeight: 24,
		textAlign: 'left',
		color: '#333',
		minHeight: '80%', // Takes 80% of screen height
		maxHeight: '80%',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.1,
		shadowRadius: 4,
		elevation: 2,
	},
	buttonContainer: {
		marginTop: 20,
		paddingBottom: 20,
	},
	button: {
		backgroundColor: '#4A90E2',
		paddingVertical: 15,
		borderRadius: 8,
		alignItems: 'center',
		justifyContent: 'center',
		shadowColor: '#000',
		shadowOffset: { width: 0, height: 2 },
		shadowOpacity: 0.2,
		shadowRadius: 4,
		elevation: 3,
	},
	buttonDisabled: {
		backgroundColor: '#A5C8F5',
	},
	buttonText: {
		color: '#fff',
		fontSize: 18,
		fontWeight: '600',
	},
});

export default AdminParagraphInputScreen;