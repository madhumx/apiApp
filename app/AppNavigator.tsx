import AsyncStorage from '@react-native-async-storage/async-storage';
import { createStackNavigator } from '@react-navigation/stack';
import React, { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';

import AddProductScreen from '@/src/screens/AddProductScreen';
import AddToCartScreen from '@/src/screens/AddToChart';
import LoginScreen from '@/src/screens/LoginScreen';
import ProductScreen from '@/src/screens/ProductScreen';
import RegisterScreen from '@/src/screens/Register';

const Stack = createStackNavigator();

export default function AppNavigator() {
  const [isLoggedIn, setIsLoggedIn] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkLogin = async () => {
      const token = await AsyncStorage.getItem('auth_token');
      if (token) {
        setIsLoggedIn(true);
      }
      setLoading(false);
    };
    checkLogin();
  }, []);

  if (loading) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center' }}>
        <ActivityIndicator size="large" />
      </View>
    );
  }

  return (
    <Stack.Navigator screenOptions={{ headerShown: false }} initialRouteName={isLoggedIn ? "ProductScreen" : "LoginScreen"}>
      {isLoggedIn ? (
        <>
          <Stack.Screen name="ProductScreen" component={ProductScreen} />
          <Stack.Screen name="AddProductScreen" component={AddProductScreen} />
          <Stack.Screen name="AddToCartScreen" component={AddToCartScreen} />
        </>
      ) : (
        <>
          <Stack.Screen name="LoginScreen">
            {props => <LoginScreen {...props} setIsLoggedIn={setIsLoggedIn} />}
          </Stack.Screen>
          <Stack.Screen name="RegisterScreen">
            {props => <RegisterScreen {...props} setIsLoggedIn={setIsLoggedIn} />}
          </Stack.Screen>
        </>
      )}
    </Stack.Navigator>
  );
}
