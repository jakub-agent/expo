import { ExperimentalStack as Stack, Link, useLocalSearchParams } from 'expo-router';
import { ScrollView, Text } from 'react-native';

export default function Messages() {
  const { folder } = useLocalSearchParams<{ folder?: string }>();
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic">
      <Stack.Screen options={{ title: folder ?? 'Messages' }} />
      {folder ? (
        [1, 2, 3].map((n) => (
          <Link
            key={n}
            testID={`message-${folder}-${n}`}
            href={`/split-view-parallel/message/${folder}-${n}`}
            style={{ fontSize: 18, padding: 16 }}>
            {`${folder} message ${n}`}
          </Link>
        ))
      ) : (
        <Text style={{ padding: 16 }}>Select a mailbox</Text>
      )}
    </ScrollView>
  );
}
