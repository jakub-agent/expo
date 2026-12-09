import { ExperimentalStack as Stack, useLocalSearchParams, usePathname } from 'expo-router';
import { ScrollView, Text } from 'react-native';

export default function Message() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const pathname = usePathname();
  return (
    <ScrollView
      contentInsetAdjustmentBehavior="automatic"
      contentContainerStyle={{ padding: 24, gap: 12 }}>
      <Stack.Screen options={{ title: `Message ${id}` }} />
      <Text testID="message-id" style={{ fontSize: 24 }}>
        {id}
      </Text>
      <Text>Pathname: {pathname}</Text>
    </ScrollView>
  );
}
