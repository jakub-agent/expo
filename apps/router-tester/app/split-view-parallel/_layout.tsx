import { SplitView } from 'expo-router/unstable-split-view';

// Each named column shows its own route group. The `(content)` group is the content column.
export default function Layout() {
  return (
    <SplitView preferredDisplayMode="twoBesideSecondary">
      <SplitView.Column name="(sidebar)" stackIntegration />
      <SplitView.Column name="(list)" stackIntegration />
      <SplitView.Content stackIntegration />
    </SplitView>
  );
}
