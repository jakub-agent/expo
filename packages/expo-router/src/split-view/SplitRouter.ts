import {
  extendRouter,
  RouterActionHandling,
  TabRouter,
  type CommonNavigationAction,
  type ParamListBase,
  type TabActionType,
  type TabNavigationState,
  type TabRouterOptions,
} from '../react-navigation/routers';

export type SplitRouterOptions = TabRouterOptions & {
  /** Child routes that the columns show. They stay in the state, so every column is rendered. */
  visibleRouteNames?: string[];
};

/** Commits the visible routes that the router adds to the rendered state. */
export const SPLIT_VIEW_ADD_ROUTES = 'SPLIT_VIEW_ADD_ROUTES';

type SplitAction = TabActionType | CommonNavigationAction | { type: typeof SPLIT_VIEW_ADD_ROUTES };

/**
 * A tab router that keeps a route for each named column, so all columns are visible at the same
 * time. Each column keeps its back history in its own child navigator.
 */
export const SplitRouter = extendRouter<
  TabNavigationState<ParamListBase>,
  TabActionType | CommonNavigationAction,
  TabRouterOptions,
  TabNavigationState<ParamListBase>,
  SplitAction,
  SplitRouterOptions
>(TabRouter, ({ baseRouter, nextKey, options: { visibleRouteNames = [] } }) => ({
  // The tab router adds a route only when it is focused or preloaded. A preloaded route ignores
  // the actions of its screens, so the visible routes are added as normal routes.
  normalizeState(input) {
    const state = baseRouter.normalizeState?.(input) ?? input;
    const missing = visibleRouteNames.filter(
      (name) =>
        state.routeNames.includes(name) && !state.routes.some((route) => route.name === name)
    );
    if (!missing.length) {
      return state;
    }
    return {
      ...state,
      routes: [...state.routes, ...missing.map((name) => ({ name, key: nextKey(name) }))],
    };
  },
  getStateForAction(state, action) {
    if (action.type === SPLIT_VIEW_ADD_ROUTES) {
      // `normalizeState` adds the routes to the returned state.
      return { state, affectedRouteKey: undefined };
    }
    return RouterActionHandling.Delegate;
  },
}));
