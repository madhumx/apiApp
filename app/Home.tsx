import React from 'react'
import { StyleSheet, View } from 'react-native'
import DrawerNavigator from "../src/Drawer/DrawerNavigation"

const Home  = () => {
  return (
    <View style={{flex:1}}>
     <DrawerNavigator></DrawerNavigator>
    </View>
  )
}

export default Home

const styles = StyleSheet.create({})