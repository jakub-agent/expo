import { ExperimentalStack as Stack } from 'expo-router';
import { Text, View } from 'react-native';

export default function NoMessage() {
  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      <Stack.Screen options={{ title: '' }} />
      <Text>No message selected</Text>
    </View>
  );
}
