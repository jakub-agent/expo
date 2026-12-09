import { fireEvent, screen, within } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { Text } from 'react-native';

import { router } from '../../imperative-api';
import { Link } from '../../link/Link';
import { act, renderRouter } from '../../testing-library';
import { Slot } from '../../views/Navigator';
import { SplitView } from '../split-view';

jest.mock('../../optional-libraries/react-native-screens', () => {
  const { View }: typeof import('react-native') = jest.requireActual('react-native');
  const actual = jest.requireActual(
    '../../optional-libraries/react-native-screens'
  ) as typeof import('../../optional-libraries/react-native-screens');

  return {
    ...actual,
    isScreens5: true,
    SafeAreaView: jest.fn(({ children }: { children?: ReactNode }) => (
      <View testID="SafeAreaView">{children}</View>
    )),
    Split: {
      ...actual.Split,
      Host: jest.fn(({ children }: { children?: ReactNode }) => (
        <View testID="Split.Host">{children}</View>
      )),
      Column: jest.fn(({ children }: { children?: ReactNode }) => (
        <View testID="Split.Column">{children}</View>
      )),
      Inspector: jest.fn(({ children }: { children?: ReactNode }) => (
        <View testID="Split.Inspector">{children}</View>
      )),
    },
    StackV5: {
      ...actual.StackV5,
      Host: jest.fn(({ children }: { children?: ReactNode }) => (
        <View testID="Stack.Host">{children}</View>
      )),
      Screen: jest.fn(({ children }: { children?: ReactNode }) => (
        <View testID="Stack.Screen">{children}</View>
      )),
      HeaderConfig: jest.fn(() => null),
    },
  };
});

afterEach(() => {
  jest.clearAllMocks();
});

it('renders the route of each named SplitView.Column next to the content route', async () => {
  await renderRouter(
    {
      _layout: () => (
        <SplitView>
          <SplitView.Column name="(sidebar)" />
          <SplitView.Column name="(list)" />
        </SplitView>
      ),
      '(sidebar)/_layout': () => <Slot />,
      '(sidebar)/folders': () => <Text testID="folders">Folders</Text>,
      '(list)/_layout': () => <Slot />,
      '(list)/inbox': () => <Text testID="inbox">Inbox</Text>,
      '(content)/_layout': () => <Slot />,
      '(content)/index': () => <Text testID="content-index">Content</Text>,
    },
    { initialUrl: '/' }
  );

  // The sidebar, the list, and the content column, in this order.
  const columns = screen.getAllByTestId('Split.Column');
  expect(columns).toHaveLength(3);
  expect(within(columns[0]!).getByTestId('folders')).toBeVisible();
  expect(within(columns[1]!).getByTestId('inbox')).toBeVisible();
  expect(within(columns[2]!).getByTestId('content-index')).toBeVisible();
});

it('renders the named SplitView.Column routes after a deep link to a content route', async () => {
  await renderRouter(
    {
      _layout: () => (
        <SplitView>
          <SplitView.Column name="(sidebar)" />
          <SplitView.Column name="(list)" />
        </SplitView>
      ),
      '(sidebar)/_layout': () => <Slot />,
      '(sidebar)/folders': () => <Text testID="folders">Folders</Text>,
      '(list)/_layout': () => <Slot />,
      '(list)/inbox': () => <Text testID="inbox">Inbox</Text>,
      '(content)/_layout': () => <Slot />,
      '(content)/index': () => <Text testID="content-index">Content</Text>,
      '(content)/message/[id]': () => <Text testID="message">Message</Text>,
    },
    { initialUrl: '/message/42' }
  );

  const columns = screen.getAllByTestId('Split.Column');
  expect(within(columns[0]!).getByTestId('folders')).toBeVisible();
  expect(within(columns[1]!).getByTestId('inbox')).toBeVisible();
  expect(within(columns[2]!).getByTestId('message')).toBeVisible();
  expect(screen).toHavePathname('/message/42');
});

it('renders the content route in the content column after a deep link to a column route', async () => {
  await renderRouter(
    {
      _layout: () => (
        <SplitView>
          <SplitView.Column name="(list)" />
        </SplitView>
      ),
      '(list)/_layout': () => <Slot />,
      '(list)/inbox': () => <Text testID="inbox">Inbox</Text>,
      '(list)/sent': () => <Text testID="sent">Sent</Text>,
      '(content)/_layout': () => <Slot />,
      '(content)/index': () => <Text testID="content-index">Content</Text>,
    },
    { initialUrl: '/sent' }
  );

  const columns = screen.getAllByTestId('Split.Column');
  expect(within(columns[0]!).getByTestId('sent')).toBeVisible();
  expect(within(columns[1]!).getByTestId('content-index')).toBeVisible();
});

it('navigates a named SplitView.Column and keeps the other columns', async () => {
  await renderRouter(
    {
      _layout: () => (
        <SplitView>
          <SplitView.Column name="(sidebar)" />
          <SplitView.Column name="(list)" />
        </SplitView>
      ),
      '(sidebar)/_layout': () => <Slot />,
      '(sidebar)/folders': () => <Text testID="folders">Folders</Text>,
      '(list)/_layout': () => <Slot />,
      '(list)/inbox': () => <Text testID="inbox">Inbox</Text>,
      '(list)/sent': () => <Text testID="sent">Sent</Text>,
      '(content)/_layout': () => <Slot />,
      '(content)/index': () => <Text testID="content-index">Content</Text>,
    },
    { initialUrl: '/' }
  );

  await act(() => router.push('/sent'));

  const columns = screen.getAllByTestId('Split.Column');
  expect(within(columns[0]!).getByTestId('folders')).toBeVisible();
  expect(within(columns[1]!).getByTestId('sent')).toBeVisible();
  expect(within(columns[2]!).getByTestId('content-index')).toBeVisible();
  expect(screen).toHavePathname('/sent');
});

it('keeps the state of a named SplitView.Column when the content route changes', async () => {
  await renderRouter(
    {
      _layout: () => (
        <SplitView>
          <SplitView.Column name="(list)" />
        </SplitView>
      ),
      '(list)/_layout': () => <Slot />,
      '(list)/inbox': () => <Text testID="inbox">Inbox</Text>,
      '(list)/sent': () => <Text testID="sent">Sent</Text>,
      '(content)/_layout': () => <Slot />,
      '(content)/index': () => <Text testID="content-index">Content</Text>,
      '(content)/message/[id]': () => <Text testID="message">Message</Text>,
    },
    { initialUrl: '/' }
  );

  await act(() => router.push('/sent'));
  await act(() => router.push('/message/1'));

  const columns = screen.getAllByTestId('Split.Column');
  expect(within(columns[0]!).getByTestId('sent')).toBeVisible();
  expect(within(columns[1]!).getByTestId('message')).toBeVisible();
  expect(screen).toHavePathname('/message/1');
});

it('navigates from a link in a named SplitView.Column after a deep link to a content route', async () => {
  await renderRouter(
    {
      _layout: () => (
        <SplitView>
          <SplitView.Column name="(list)" />
        </SplitView>
      ),
      '(list)/_layout': () => <Slot />,
      '(list)/inbox': () => (
        <Link testID="open-message" href="/message/2">
          Open
        </Link>
      ),
      '(content)/_layout': () => <Slot />,
      '(content)/index': () => <Text testID="content-index">Content</Text>,
      '(content)/message/[id]': () => <Text testID="message">Message</Text>,
    },
    { initialUrl: '/message/1' }
  );

  await act(() => fireEvent.press(screen.getByTestId('open-message')));

  expect(screen).toHavePathname('/message/2');
});

it('renders a named SplitView.Column route without a Stack.Host when stackIntegration is set', async () => {
  await renderRouter(
    {
      _layout: () => (
        <SplitView>
          <SplitView.Column name="(list)" stackIntegration />
        </SplitView>
      ),
      '(list)/_layout': () => <Slot />,
      '(list)/inbox': () => <Text testID="inbox">Inbox</Text>,
      '(content)/_layout': () => <Slot />,
      '(content)/index': () => <Text testID="content-index">Content</Text>,
    },
    { initialUrl: '/' }
  );

  const listColumn = screen.getAllByTestId('Split.Column')[0]!;
  expect(within(listColumn).getByTestId('inbox')).toBeVisible();
  expect(within(listColumn).queryByTestId('Stack.Host')).toBeNull();
});

it('renders the +not-found route of the split layout in the content column', async () => {
  await renderRouter(
    {
      'mail/_layout': () => (
        <SplitView>
          <SplitView.Column name="(list)" />
        </SplitView>
      ),
      'mail/(list)/_layout': () => <Slot />,
      'mail/(list)/inbox': () => <Text testID="inbox">Inbox</Text>,
      'mail/(content)/_layout': () => <Slot />,
      'mail/(content)/index': () => <Text testID="content-index">Content</Text>,
      'mail/+not-found': () => <Text testID="not-found">Not found</Text>,
    },
    { initialUrl: '/mail' }
  );

  await act(() => router.push('/mail/missing'));

  const columns = screen.getAllByTestId('Split.Column');
  expect(within(columns[0]!).getByTestId('inbox')).toBeVisible();
  expect(within(columns[1]!).getByTestId('not-found')).toBeVisible();
});

it('renders the children of a SplitView.Column without name when stackIntegration is set', async () => {
  await renderRouter(
    {
      _layout: () => (
        <SplitView>
          <SplitView.Column stackIntegration>
            <Text testID="sidebar">Sidebar</Text>
          </SplitView.Column>
        </SplitView>
      ),
      index: () => <Text testID="index">Index</Text>,
    },
    { initialUrl: '/' }
  );

  const sidebarColumn = screen.getAllByTestId('Split.Column')[0]!;
  expect(within(sidebarColumn).getByTestId('sidebar')).toBeVisible();
});

it('rejects a SplitView.Column name that does not match a child route', async () => {
  await expect(
    async () =>
      await renderRouter(
        {
          _layout: () => (
            <SplitView>
              <SplitView.Column name="(missing)" />
            </SplitView>
          ),
          '(content)/_layout': () => <Slot />,
          '(content)/index': () => <Text>Content</Text>,
        },
        { initialUrl: '/' }
      )
  ).rejects.toThrow(
    'SplitView.Column name "(missing)" does not match a child route of the layout "./_layout.js". The child routes are: "(content)". Use the name of a child route, for example a route group with its own _layout, such as "(sidebar)".'
  );
});

it('rejects two SplitView.Column components with the same name', async () => {
  await expect(
    async () =>
      await renderRouter(
        {
          _layout: () => (
            <SplitView>
              <SplitView.Column name="(list)" />
              <SplitView.Column name="(list)" />
            </SplitView>
          ),
          '(list)/_layout': () => <Slot />,
          '(list)/inbox': () => <Text>Inbox</Text>,
          '(content)/_layout': () => <Slot />,
          '(content)/index': () => <Text>Content</Text>,
        },
        { initialUrl: '/' }
      )
  ).rejects.toThrow(
    'More than one SplitView.Column has the name "(list)". Each route can be shown in only one column. Remove the duplicate name.'
  );
});

it('rejects named SplitView.Column components when more than one child route is left for the content column', async () => {
  await expect(
    async () =>
      await renderRouter(
        {
          _layout: () => (
            <SplitView>
              <SplitView.Column name="(list)" />
            </SplitView>
          ),
          '(list)/_layout': () => <Slot />,
          '(list)/inbox': () => <Text>Inbox</Text>,
          index: () => <Text>Index</Text>,
          about: () => <Text>About</Text>,
        },
        { initialUrl: '/' }
      )
  ).rejects.toThrow(
    'SplitView in "./_layout.js" must have exactly one child route that is not shown in a named SplitView.Column, because that route is the content column. Found 2: "index", "about". Move the content routes into one route group with its own _layout, such as "(content)".'
  );
});

it('rejects named SplitView.Column components when no child route is left for the content column', async () => {
  await expect(
    async () =>
      await renderRouter(
        {
          _layout: () => (
            <SplitView>
              <SplitView.Column name="(list)" />
            </SplitView>
          ),
          '(list)/_layout': () => <Slot />,
          '(list)/inbox': () => <Text>Inbox</Text>,
        },
        { initialUrl: '/inbox' }
      )
  ).rejects.toThrow(
    'SplitView in "./_layout.js" has no child route for the content column, because every child route is shown in a named SplitView.Column. Add a content route, such as a "(content)" route group with its own _layout, or remove name from one SplitView.Column.'
  );
});
