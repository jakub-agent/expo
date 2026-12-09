import React, { use, useEffect, useState, type ReactElement, type ReactNode } from 'react';

import { useRouteNode, type RouteNode } from '../Route';
import { isScreens5, Split, type SplitHostProps } from '../optional-libraries/react-native-screens';
import { IsWithinNativeNavigator } from '../standard-navigation';
import { useWarnOnce } from '../useDeprecated';
import { isChildOfType } from '../utils/children';
import { Navigator, Slot, useNavigatorContext } from '../views/Navigator';
import { SplitColumnStackContext } from './SplitColumnStackContext';
import { SPLIT_VIEW_ADD_ROUTES, SplitRouter } from './SplitRouter';
import {
  getSafeAreaChildren,
  getSplitColumnChildren,
  SplitViewColumn,
  SplitViewContent,
  SplitViewInspector,
  type SplitViewColumnProps,
  type SplitViewContentProps,
} from './elements';

/**
 * For full list of supported props, see [`SplitHostProps`](http://github.com/software-mansion/react-native-screens/blob/main/src/components/gamma/split/SplitHost.types.ts#L117)
 */
export interface SplitViewProps extends Omit<SplitHostProps, 'children'> {
  children?: ReactNode;
  /**
   * Enables React Activity for screens rendered by the detail slot. Has no effect when a
   * `SplitView.Column` has a `name`.
   * @default false
   */
  activityEnabled?: boolean;
  /**
   * When SplitView applies the left and right safe area insets to the content of each column and inspector.
   * - `'expanded'`: only while the split view shows more than one column.
   * - `'always'`: in all modes.
   * - `'never'`: never. Apply the insets yourself, for example with `SafeAreaView` from `react-native-screens/experimental`.
   *   Otherwise, the content can show under the sidebar.
   * @default 'expanded'
   */
  horizontalSafeAreaInsets?: 'expanded' | 'always' | 'never';
}

function SplitViewNavigator({
  children,
  activityEnabled,
  horizontalSafeAreaInsets = 'expanded',
  onCollapse,
  onExpand,
  ...splitViewHostProps
}: SplitViewProps) {
  // The native split view starts expanded. It sends `onCollapse` after mount when it starts in one column.
  // TODO(ENG-28941): Get this value from react-native-screens.
  const [isExpanded, setIsExpanded] = useState(true);
  const node = useRouteNode();
  const allChildrenArray = React.Children.toArray(children);
  const columnChildren = allChildrenArray.filter((child) => isChildOfType(child, SplitViewColumn));
  const inspectorChildren = allChildrenArray.filter((child) =>
    isChildOfType(child, SplitViewInspector)
  );
  const contentChildren = allChildrenArray.filter((child) =>
    isChildOfType(child, SplitViewContent)
  );
  const numberOfSidebars = columnChildren.length;
  const numberOfInspectors = inspectorChildren.length;
  const contentProps = contentChildren[0]?.props;
  // Hooks must run before the early returns below, so the guards repeat their conditions.
  const isIOS = process.env.EXPO_OS === 'ios';
  useWarnOnce(
    'SplitView.Content is missing. Add <SplitView.Content /> to SplitView to configure the content column.',
    isIOS && numberOfSidebars + numberOfInspectors > 0 && contentChildren.length === 0
  );
  useWarnOnce(
    'SplitView.Inspector ignores the header prop, because react-native-screens 5 does not support a header in the inspector. Remove header from SplitView.Inspector.',
    isIOS && inspectorChildren.some((child) => child.props.header)
  );
  useWarnOnce(
    'SplitView.Content ignores the header prop when stackIntegration is set, because the stack of the content route shows the navigation bar. Set the title in the screen options of that stack, or remove stackIntegration.',
    isIOS && !!contentProps?.stackIntegration && !!contentProps.header
  );

  if (use(IsWithinNativeNavigator)) {
    throw new Error('SplitView cannot be used inside another native navigator.');
  }

  if (process.env.EXPO_OS !== 'ios') {
    console.warn(
      'SplitView is only supported on iOS. The SplitView will behave like a Slot navigator on other platforms.'
    );
    return <Slot activityEnabled={activityEnabled} />;
  }

  if (!isScreens5) {
    throw new Error(
      'SplitView requires react-native-screens 5. The installed version is older and does not have the Split and Stack integration. Install react-native-screens 5.0.0-beta.2 or newer.'
    );
  }

  if (
    allChildrenArray.length !==
    columnChildren.length + inspectorChildren.length + contentChildren.length
  ) {
    console.warn(
      'Only SplitView.Column, SplitView.Content and SplitView.Inspector components are allowed as direct children of SplitView.'
    );
  }

  if (numberOfSidebars > 2) {
    throw new Error('There can only be two SplitView.Column in the SplitView.');
  }

  if (contentChildren.length > 1) {
    throw new Error('There can only be one SplitView.Content in the SplitView.');
  }

  if (numberOfSidebars + numberOfInspectors === 0) {
    console.warn('No SplitView.Column and SplitView.Inspector found in SplitView.');
    return <Slot activityEnabled={activityEnabled} />;
  }

  const applyHorizontalInsets =
    horizontalSafeAreaInsets === 'always' ||
    (horizontalSafeAreaInsets === 'expanded' && isExpanded);

  const hostProps: Omit<SplitHostProps, 'children'> = {
    ...splitViewHostProps,
    onCollapse: (event) => {
      setIsExpanded(false);
      onCollapse?.(event);
    },
    onExpand: (event) => {
      setIsExpanded(true);
      onExpand?.(event);
    },
  };
  const layout = {
    columnChildren,
    inspectorChildren,
    contentProps,
    applyHorizontalInsets,
    hostProps,
  };

  const columnRouteNames = columnChildren.flatMap((child) =>
    child.props.name ? [child.props.name] : []
  );
  if (!columnRouteNames.length) {
    const slot = <Slot activityEnabled={activityEnabled} />;
    return <SplitViewHost {...layout} renderRoute={() => slot} />;
  }

  const contentRouteName = getContentRouteName(node, columnRouteNames);
  const visibleRouteNames = [...columnRouteNames, contentRouteName];
  return (
    <Navigator router={SplitRouter} routerOptions={{ visibleRouteNames, backBehavior: 'none' }}>
      <SplitViewRoutes
        {...layout}
        columnRouteNames={columnRouteNames}
        contentRouteName={contentRouteName}
      />
    </Navigator>
  );
}

function getContentRouteName(node: RouteNode | null, columnRouteNames: string[]) {
  const contextKey = node?.contextKey;
  const routeNames = (node?.children ?? [])
    .filter((child) => !child.internal && child.route !== '+not-found')
    .map((child) => child.route);
  for (const [index, name] of columnRouteNames.entries()) {
    if (!routeNames.includes(name)) {
      throw new Error(
        `SplitView.Column name "${name}" does not match a child route of the layout "${contextKey}". The child routes are: ${routeNames.map((route) => `"${route}"`).join(', ')}. Use the name of a child route, for example a route group with its own _layout, such as "(sidebar)".`
      );
    }
    if (columnRouteNames.indexOf(name) !== index) {
      throw new Error(
        `More than one SplitView.Column has the name "${name}". Each route can be shown in only one column. Remove the duplicate name.`
      );
    }
  }
  const contentRouteNames = routeNames.filter((name) => !columnRouteNames.includes(name));
  if (!contentRouteNames.length) {
    throw new Error(
      `SplitView in "${contextKey}" has no child route for the content column, because every child route is shown in a named SplitView.Column. Add a content route, such as a "(content)" route group with its own _layout, or remove name from one SplitView.Column.`
    );
  }
  if (contentRouteNames.length > 1) {
    throw new Error(
      `SplitView in "${contextKey}" must have exactly one child route that is not shown in a named SplitView.Column, because that route is the content column. Found ${contentRouteNames.length}: ${contentRouteNames.map((route) => `"${route}"`).join(', ')}. Move the content routes into one route group with its own _layout, such as "(content)".`
    );
  }
  return contentRouteNames[0]!;
}

function SplitViewRoutes({
  columnRouteNames,
  contentRouteName,
  ...layout
}: Omit<SplitViewHostProps, 'renderRoute'> & {
  columnRouteNames: string[];
  contentRouteName: string;
}) {
  const { state, descriptors, navigation } = useNavigatorContext();

  // The router adds the visible routes to the rendered state. This stores them in the navigation
  // tree, so the navigators in the columns can handle actions.
  useEffect(() => {
    const { routes } = navigation.getState();
    const visibleRouteNames = [...columnRouteNames, contentRouteName];
    if (visibleRouteNames.some((name) => !routes.some((route) => route.name === name))) {
      navigation.dispatch({ type: SPLIT_VIEW_ADD_ROUTES });
    }
  });

  const focusedRouteName = state.routes[state.index]?.name;
  // The content column also shows a focused route that no column shows, for example `+not-found`.
  const renderRoute = (
    name = focusedRouteName && !columnRouteNames.includes(focusedRouteName)
      ? focusedRouteName
      : contentRouteName
  ) => {
    const route = state.routes.find((route) => route.name === name);
    return route ? (descriptors[route.key]?.render() ?? null) : null;
  };
  return <SplitViewHost {...layout} renderRoute={renderRoute} />;
}

type SplitViewHostProps = {
  columnChildren: ReactElement<SplitViewColumnProps>[];
  inspectorChildren: ReactElement<SplitViewColumnProps>[];
  contentProps: SplitViewContentProps | undefined;
  applyHorizontalInsets: boolean;
  hostProps: Omit<SplitHostProps, 'children'>;
  /** Renders the route with this name, or the content route when the name is `undefined`. */
  renderRoute: (name?: string) => ReactNode;
};

function SplitViewHost({
  columnChildren,
  inspectorChildren,
  contentProps,
  applyHorizontalInsets,
  hostProps,
  renderRoute,
}: SplitViewHostProps) {
  const getColumnChildren = (
    { children, header, stackIntegration }: SplitViewColumnProps,
    route: ReactNode
  ) =>
    stackIntegration && route ? (
      <SplitColumnStackContext value>{route}</SplitColumnStackContext>
    ) : (
      getSplitColumnChildren({ children: route ?? children, header }, applyHorizontalInsets)
    );

  // Split.Host gives a column index only to direct children whose type is Split.Column.
  const columns = columnChildren.map((child) => (
    <Split.Column key={child.key}>
      {getColumnChildren(child.props, child.props.name ? renderRoute(child.props.name) : null)}
    </Split.Column>
  ));
  const inspectors = inspectorChildren.map((child) => (
    <Split.Inspector key={child.key}>
      {getSafeAreaChildren(child.props.children, applyHorizontalInsets)}
    </Split.Inspector>
  ));
  const numberOfColumns = columnChildren.length + inspectorChildren.length;

  // The key is needed, because number of columns cannot be changed dynamically
  return (
    <IsWithinNativeNavigator value>
      <Split.Host key={numberOfColumns} {...hostProps}>
        {columns}
        <Split.Column>{getColumnChildren(contentProps ?? {}, renderRoute())}</Split.Column>
        {inspectors}
      </Split.Host>
    </IsWithinNativeNavigator>
  );
}

export const SplitView = Object.assign(SplitViewNavigator, {
  Column: SplitViewColumn,
  Content: SplitViewContent,
  Inspector: SplitViewInspector,
});
