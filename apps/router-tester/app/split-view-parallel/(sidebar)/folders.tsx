import { ExperimentalStack as Stack, Link } from 'expo-router';
import { ScrollView, Text } from 'react-native';

const FOLDERS = ['inbox', 'sent', 'drafts'];

export default function Folders() {
  return (
    <ScrollView contentInsetAdjustmentBehavior="automatic">
      <Stack.Screen options={{ title: 'Mailboxes' }} />
      {FOLDERS.map((folder) => (
        <Link
          key={folder}
          testID={`folder-${folder}`}
          href={`/split-view-parallel/${folder}`}
          style={{ fontSize: 18, padding: 16 }}>
          {folder}
        </Link>
      ))}
      <Text style={{ padding: 16, color: 'gray' }}>Sidebar route: (sidebar)/folders</Text>
    </ScrollView>
  );
}
