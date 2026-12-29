import React, { useEffect } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

import DashboardScreen from './src/screens/DashboardScreen';
import VehiclesScreen from './src/screens/VehiclesScreen';
import AddVehicleScreen from './src/screens/AddVehicleScreen';
import CustomersScreen from './src/screens/CustomersScreen';
import { flushPendingOperations } from './src/services/syncService';

const Tab = createBottomTabNavigator();
const VehiclesStack = createNativeStackNavigator();

function VehiclesStackNavigator() {
  return (
    <VehiclesStack.Navigator>
      <VehiclesStack.Screen
        name="VehiclesList"
        component={VehiclesScreen}
        options={{ title: 'Vehicles & Stock' }}
      />
      <VehiclesStack.Screen
        name="AddVehicle"
        component={AddVehicleScreen}
        options={{ title: 'Add Tractor / Vehicle' }}
      />
    </VehiclesStack.Navigator>
  );
}

export default function App() {
  useEffect(() => {
    flushPendingOperations();
    const interval = setInterval(flushPendingOperations, 30000);
    return () => clearInterval(interval);
  }, []);

  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <Tab.Navigator
          screenOptions={({ route }) => ({
            headerShown: true,
            tabBarActiveTintColor: '#1d4ed8',
            tabBarInactiveTintColor: '#6b7280',
            tabBarIcon: ({ focused, color, size }) => {
              let iconName = 'home';
              if (route.name === 'DashboardTab') {
                iconName = focused ? 'stats-chart' : 'stats-chart-outline';
              } else if (route.name === 'VehiclesTab') {
                iconName = focused ? 'car-sport' : 'car-sport-outline';
              } else if (route.name === 'CustomersTab') {
                iconName = focused ? 'people' : 'people-outline';
              }
              return <Ionicons name={iconName} size={size} color={color} />;
            },
          })}
        >
          <Tab.Screen
            name="DashboardTab"
            component={DashboardScreen}
            options={{ title: 'Khata Dashboard' }}
          />
          <Tab.Screen
            name="VehiclesTab"
            component={VehiclesStackNavigator}
            options={{ headerShown: false, title: 'Vehicles' }}
          />
          <Tab.Screen
            name="CustomersTab"
            component={CustomersScreen}
            options={{ title: 'Customers & Qist' }}
          />
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}