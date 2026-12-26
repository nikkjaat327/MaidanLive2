import { a as __toESM } from "./rolldown-runtime-IU03mCrw.js";
import { $i as require_react } from "./icons-vendor-BrH_wgPl.js";
import { T as axios, _ as performSingleFlightRefresh, b as getBackendOrigin, c as CUSTOMER_USER_CACHE_KEY, f as ensureFreshPortalToken, l as adminApi, m as getJwtRemainingMs, n as ADMIN_TOKEN_KEY, o as CUSTOMER_REFRESH_KEY, r as ADMIN_USER_CACHE_KEY, s as CUSTOMER_TOKEN_KEY, t as ADMIN_REFRESH_KEY, u as customerApi, v as publicApi } from "./httpClient-DDeKIgOY.js";
import { t as platformOpsService } from "./platformOpsService-YNQKld8F.js";
import { t as communityService } from "./communityService-Df31C-LT.js";
import { g as pickFresherScore, t as getSocketClient } from "./socketClient-DkPELn5k.js";
import { A as Subscribable, C as resolveQueryValue, E as skipToken, b as noop, c as Removable, h as hashQueryKeyByOptions, i as Query, k as focusManager, l as notifyManager, m as hashKey, n as getAuthScopeKey, o as createRetryer, p as functionalUpdate, r as queryKeys, s as onlineManager, v as matchMutation, x as partialMatchKey, y as matchQuery } from "./queryKeys-soaF7rxF.js";
import { l as useLocation, t as require_jsx_runtime } from "./react-vendor-jU9SdhP0.js";
import { n as invalidateCachedImageUrl } from "./imageCache-BtfK9BUu.js";
import { t as Capacitor } from "./dist-CFkD9yQB.js";
import { a as requestPermission, s as PushNotifications } from "./permissionService-SvsZlVYQ.js";
import { t as MaidanNative } from "./maidanNativePlugin-DM3P7zRJ.js";
// node_modules/@tanstack/query-core/build/modern/mutation.js
/**
* Represents a single mutation attempt. A `Mutation` holds the mutation's
* options, state (data/error/status), and the `MutationObserver`s currently
* subscribed to it.
*
* Instances are created and managed internally by `MutationCache`; application
* code typically interacts with mutations indirectly through `QueryClient` or
* a framework hook like `useMutation`. Direct access to a `Mutation` instance
* is possible via `mutationCache.find()`/`getAll()` for inspecting cache state.
* @example
* ```ts
* const mutationCache = queryClient.getMutationCache()
*
* const mutation = mutationCache.find({ mutationKey: ['addPost'] })
* ```
*/
var Mutation = class extends Removable {
	#client;
	#observers;
	#mutationCache;
	#retryer;
	constructor(config) {
		super();
		this.#client = config.client;
		this.mutationId = config.mutationId;
		this.#mutationCache = config.mutationCache;
		this.#observers = [];
		this.state = config.state || getDefaultState();
		this.setOptions(config.options);
		this.scheduleGc();
	}
	/**
	* Replaces the mutation's options and applies their `gcTime`.
	* @internal
	* @param options - The new mutation options.
	*/
	setOptions(options) {
		this.options = options;
		this.updateGcTime(this.options.gcTime);
	}
	/**
	* The `meta` object passed in the mutation's options, if any.
	* @returns The mutation's `meta`, or `undefined` if none was set.
	*/
	get meta() {
		return this.options.meta;
	}
	/**
	* Subscribes an observer to the mutation and stops its garbage collection.
	* @internal
	* @param observer - The observer to add. Adding an observer that is already subscribed does
	* nothing.
	*/
	addObserver(observer) {
		if (!this.#observers.includes(observer)) {
			this.#observers.push(observer);
			this.clearGcTimeout();
			this.#mutationCache.notify({
				type: "observerAdded",
				mutation: this,
				observer
			});
		}
	}
	/**
	* Unsubscribes an observer from the mutation.
	* @internal
	* @param observer - The observer to remove. Schedules garbage collection if the mutation
	* is still in the cache.
	*/
	removeObserver(observer) {
		this.#observers = this.#observers.filter((x) => x !== observer);
		if (this.#mutationCache.has(this)) this.scheduleGc();
		this.#mutationCache.notify({
			type: "observerRemoved",
			mutation: this,
			observer
		});
	}
	optionalRemove() {
		if (!this.#observers.length) {
			if (this.state.status === "pending") this.scheduleGc();
			else this.#mutationCache.remove(this);
		}
	}
	/**
	* Resumes a mutation that is currently paused or was restored from a
	* dehydrated, still-`pending` state.
	*
	* - If this mutation has an active retryer (it paused mid-attempt, e.g. due
	*   to the network mode or scope-based queuing), its retryer is resumed.
	* - Otherwise, if the mutation's status is still `pending` (e.g. it was
	*   dehydrated while an attempt was in flight and never got a retryer in
	*   this instance), `execute` is called again with the last known variables.
	* - Otherwise the mutation has already settled and this resolves immediately
	*   without running anything again.
	* @returns A promise that settles with the resumed mutation: it rejects if the mutation fails.
	* It resolves immediately if the mutation has already settled.
	* @see {@link Mutation#execute}
	* @example
	* ```ts
	* // typically driven by reconnect handling, e.g. queryClient.resumePausedMutations()
	* const mutation = mutationCache.find({ mutationKey: ['addPost'] })
	* await mutation?.continue()
	* ```
	*/
	continue() {
		return this.#retryer?.continue() ?? (this.state.status === "pending" ? this.execute(this.state.variables) : Promise.resolve());
	}
	/**
	* Runs the mutation function for the given variables through a retryer, and
	* drives the mutation's state and lifecycle callbacks through to settlement.
	*
	* If this mutation's state is already `pending` when `execute` is called
	* (i.e. it was restored, still in-flight, from a dehydrated state), the
	* `onMutate` step is skipped and a `continue` action is dispatched to
	* unpause it; otherwise a `pending` action is dispatched first, then the
	* mutation cache's `onMutate` and the mutation's own `onMutate` option are
	* awaited in that order, and the resulting context is stored.
	*
	* The mutation function is then run (subject to `retry`/`retryDelay`/
	* `networkMode`, and to the mutation cache's scope-based serialization).
	* On success, the cache's `onSuccess`/`onSettled` callbacks run before the
	* mutation's own `onSuccess`/`onSettled` options, a `success` action is
	* dispatched, and the resolved data is returned. On failure, the same
	* cache-then-option ordering is used for `onError`/`onSettled`, but each of
	* those four callbacks is individually caught so that a throwing callback
	* cannot mask the original error; an `error` action is then dispatched and
	* the original error is re-thrown.
	* @param variables - The variables passed to the `mutationFn`.
	* @returns A promise that resolves with the mutation's data, or rejects with its error.
	* @see {@link Mutation#continue}
	* @example
	* ```ts
	* // Called internally by `MutationObserver.mutate` and `Mutation.continue` —
	* // applications normally trigger mutations through those, not this method.
	* const data = await mutation.execute(variables)
	* ```
	*/
	async execute(variables) {
		const onContinue = () => {
			this.#dispatch({ type: "continue" });
		};
		const mutationFnContext = {
			client: this.#client,
			meta: this.options.meta,
			mutationKey: this.options.mutationKey
		};
		const retryer = this.#retryer = createRetryer({
			fn: () => {
				if (!this.options.mutationFn) return Promise.reject(/* @__PURE__ */ new Error("No mutationFn found"));
				return this.options.mutationFn(variables, mutationFnContext);
			},
			onFail: (failureCount, error) => {
				this.#dispatch({
					type: "failed",
					failureCount,
					error
				});
			},
			onPause: () => {
				this.#dispatch({ type: "pause" });
			},
			onContinue,
			retry: this.options.retry ?? 0,
			retryDelay: this.options.retryDelay,
			networkMode: this.options.networkMode,
			canRun: () => this.#mutationCache.canRun(this)
		});
		const restored = this.state.status === "pending";
		const isPaused = !retryer.canStart();
		try {
			if (restored) onContinue();
			else {
				this.#dispatch({
					type: "pending",
					variables,
					isPaused
				});
				if (this.#mutationCache.config.onMutate) await this.#mutationCache.config.onMutate(variables, this, mutationFnContext);
				const context = await this.options.onMutate?.(variables, mutationFnContext);
				if (context !== this.state.context) this.#dispatch({
					type: "pending",
					context,
					variables,
					isPaused
				});
			}
			if (this.state.isPaused && retryer.canStart()) onContinue();
			const data = await retryer.start();
			await this.#mutationCache.config.onSuccess?.(data, variables, this.state.context, this, mutationFnContext);
			await this.options.onSuccess?.(data, variables, this.state.context, mutationFnContext);
			await this.#mutationCache.config.onSettled?.(data, null, this.state.variables, this.state.context, this, mutationFnContext);
			await this.options.onSettled?.(data, null, variables, this.state.context, mutationFnContext);
			this.#dispatch({
				type: "success",
				data
			});
			return data;
		} catch (error) {
			try {
				await this.#mutationCache.config.onError?.(error, variables, this.state.context, this, mutationFnContext);
			} catch (e) {
				Promise.reject(e);
			}
			try {
				await this.options.onError?.(error, variables, this.state.context, mutationFnContext);
			} catch (e) {
				Promise.reject(e);
			}
			try {
				await this.#mutationCache.config.onSettled?.(void 0, error, this.state.variables, this.state.context, this, mutationFnContext);
			} catch (e) {
				Promise.reject(e);
			}
			try {
				await this.options.onSettled?.(void 0, error, variables, this.state.context, mutationFnContext);
			} catch (e) {
				Promise.reject(e);
			}
			this.#dispatch({
				type: "error",
				error
			});
			throw error;
		} finally {
			if (this.#retryer === retryer) this.#retryer = void 0;
			this.#mutationCache.runNext(this);
		}
	}
	#dispatch(action) {
		const reducer = (state) => {
			switch (action.type) {
				case "failed": return {
					...state,
					failureCount: action.failureCount,
					failureReason: action.error
				};
				case "pause": return {
					...state,
					isPaused: true
				};
				case "continue": return {
					...state,
					isPaused: false
				};
				case "pending": return {
					...state,
					context: action.context,
					data: void 0,
					failureCount: 0,
					failureReason: null,
					error: null,
					isPaused: action.isPaused,
					status: "pending",
					variables: action.variables,
					submittedAt: Date.now()
				};
				case "success": return {
					...state,
					data: action.data,
					failureCount: 0,
					failureReason: null,
					error: null,
					status: "success",
					isPaused: false
				};
				case "error": return {
					...state,
					data: void 0,
					error: action.error,
					failureCount: state.failureCount + 1,
					failureReason: action.error,
					isPaused: false,
					status: "error"
				};
			}
		};
		this.state = reducer(this.state);
		notifyManager.batch(() => {
			this.#observers.forEach((observer) => {
				observer.onMutationUpdate(action);
			});
			this.#mutationCache.notify({
				mutation: this,
				type: "updated",
				action
			});
		});
	}
};
/**
* Returns the initial state of a mutation: `'idle'`, with no data, error, or variables.
* @returns The initial mutation state.
*/
function getDefaultState() {
	return {
		context: void 0,
		data: void 0,
		error: null,
		failureCount: 0,
		failureReason: null,
		isPaused: false,
		status: "idle",
		variables: void 0,
		submittedAt: 0
	};
}
// node_modules/@tanstack/query-core/build/modern/mutationCache.js
/**
* The `MutationCache` is the storage for mutations.
*
* Normally, you will not interact with the `MutationCache` directly and instead use a
* `QueryClient`. You can subscribe to it (inherited from `Subscribable`) to be informed of
* safe/known updates to the cache, such as mutations being added, removed, or updated.
* @example
* ```ts
* const unsubscribe = mutationCache.subscribe((event) => {
*   console.log(event.type, event.mutation)
* })
* ```
*/
var MutationCache = class extends Subscribable {
	#mutations;
	#scopes;
	#mutationId;
	constructor(config = {}) {
		super();
		this.config = config;
		this.#mutations = /* @__PURE__ */ new Set();
		this.#scopes = /* @__PURE__ */ new Map();
		this.#mutationId = 0;
	}
	/**
	* Creates a mutation and adds it to the cache.
	* @internal
	* @param client - The client the mutation belongs to, used to default its options.
	* @param options - The mutation options. They are defaulted with {@link
	* QueryClient#defaultMutationOptions}.
	* @param state - The initial state of the mutation, e.g. when restoring a dehydrated mutation.
	* @returns The new mutation, already added to the cache.
	*/
	build(client, options, state) {
		const mutation = new Mutation({
			client,
			mutationCache: this,
			mutationId: ++this.#mutationId,
			options: client.defaultMutationOptions(options),
			state
		});
		this.add(mutation);
		return mutation;
	}
	/**
	* Adds a mutation to the cache.
	* @internal
	* @param mutation - The mutation to add. If it has a `scope`, it is queued in that scope.
	*/
	add(mutation) {
		this.#mutations.add(mutation);
		const scope = scopeFor(mutation);
		if (typeof scope === "string") {
			const scopedMutations = this.#scopes.get(scope);
			if (scopedMutations) scopedMutations.push(mutation);
			else this.#scopes.set(scope, [mutation]);
		}
		this.notify({
			type: "added",
			mutation
		});
	}
	/**
	* Removes a mutation from the cache and clears its garbage collection timer.
	* @internal
	* @param mutation - The mutation to remove, also from its scope's queue.
	*/
	remove(mutation) {
		if (this.#mutations.delete(mutation)) {
			mutation.destroy();
			const scope = scopeFor(mutation);
			if (typeof scope === "string") {
				const scopedMutations = this.#scopes.get(scope);
				if (scopedMutations) {
					if (scopedMutations.length > 1) {
						const index = scopedMutations.indexOf(mutation);
						if (index !== -1) scopedMutations.splice(index, 1);
					} else if (scopedMutations[0] === mutation) this.#scopes.delete(scope);
				}
			}
		}
		this.notify({
			type: "removed",
			mutation
		});
	}
	/**
	* Checks whether this cache still holds the given mutation.
	* @internal
	* @param mutation - The mutation to check.
	* @returns Whether the mutation is in the cache.
	*/
	has(mutation) {
		return this.#mutations.has(mutation);
	}
	/**
	* Checks whether a mutation can run now, given the other mutations in its `scope`.
	* @internal
	* @param mutation - The mutation to check.
	* @returns `true` if the mutation has no `scope`, or no other mutation in its scope is pending
	* ahead of it.
	*/
	canRun(mutation) {
		const scope = scopeFor(mutation);
		if (typeof scope === "string") {
			const firstPendingMutation = this.#scopes.get(scope)?.find((m) => m.state.status === "pending");
			return !firstPendingMutation || firstPendingMutation === mutation;
		} else return true;
	}
	/**
	* Continues the next paused mutation in the same `scope` after a mutation finishes.
	* @internal
	* @param mutation - The mutation that finished.
	* @returns A promise that resolves once the next paused mutation in the same scope has continued,
	* or immediately if there is none.
	*/
	runNext(mutation) {
		const scope = scopeFor(mutation);
		if (typeof scope === "string") return (this.#scopes.get(scope)?.find((m) => m !== mutation && m.state.isPaused))?.continue() ?? Promise.resolve();
		else return Promise.resolve();
	}
	/**
	* Removes all mutations and clears their garbage collection timers.
	* Mutations that are already running continue to execute.
	* @example
	* ```ts
	* const mutationCache = queryClient.getMutationCache()
	*
	* mutationCache.clear()
	* ```
	*/
	clear() {
		notifyManager.batch(() => {
			const mutations = this.getAll();
			this.#mutations.clear();
			this.#scopes.clear();
			mutations.forEach((mutation) => mutation.destroy());
			mutations.forEach((mutation) => {
				this.notify({
					type: "removed",
					mutation
				});
			});
		});
	}
	/**
	* Returns all mutations within the cache.
	*
	* This is not typically needed for most applications, but can come in handy when needing more
	* information about a mutation in rare scenarios.
	* @returns Every mutation in the cache.
	* @example
	* ```ts
	* const mutationCache = queryClient.getMutationCache()
	*
	* const mutations = mutationCache.getAll()
	* ```
	*/
	getAll() {
		return Array.from(this.#mutations);
	}
	/**
	* A slightly more advanced method that can be used to get an existing mutation instance from
	* the cache. If the mutation does not exist, `undefined` is returned.
	*
	* This is not typically needed for most applications, but can come in handy when needing more
	* information about a mutation in rare scenarios.
	* @param filters - The filters to match. `exact` defaults to `true`.
	* @returns The first matching mutation, or `undefined`.
	* @see {@link MutationCache#findAll}
	* @example
	* ```ts
	* const mutationCache = queryClient.getMutationCache()
	*
	* const mutation = mutationCache.find({ mutationKey: ['addPost'] })
	* ```
	*/
	find(filters) {
		const defaultedFilters = {
			exact: true,
			...filters
		};
		return this.getAll().find((mutation) => matchMutation(defaultedFilters, mutation));
	}
	/**
	* An even more advanced method that can be used to get existing mutation instances from the
	* cache that match the given filters. If no mutations match, an empty array is returned.
	*
	* This is not typically needed for most applications, but can come in handy when needing more
	* information about mutations in rare scenarios.
	* @param filters - The filters to match. Without filters, every mutation is returned.
	* @returns The matching mutations.
	* @see {@link MutationCache#find}
	* @example
	* ```ts
	* const mutationCache = queryClient.getMutationCache()
	*
	* const mutations = mutationCache.findAll({ mutationKey: ['addPost'] })
	* ```
	*/
	findAll(filters = {}) {
		return this.getAll().filter((mutation) => matchMutation(filters, mutation));
	}
	/**
	* Notifies every cache listener of an event, in one batch.
	* @internal
	* @param event - The event passed to every listener.
	*/
	notify(event) {
		notifyManager.batch(() => {
			this.listeners.forEach((listener) => {
				listener(event);
			});
		});
	}
	/**
	* Continues every paused mutation, e.g. when the app comes back online.
	* @internal
	* @returns A promise that resolves once every paused mutation has continued and settled.
	*/
	resumePausedMutations() {
		const pausedMutations = this.getAll().filter((x) => x.state.isPaused);
		return notifyManager.batch(() => Promise.all(pausedMutations.map((mutation) => mutation.continue().catch(noop))));
	}
};
/**
* Returns the scope id of a mutation, used to run mutations with the same scope one after another.
* @param mutation - The mutation to read the scope of.
* @returns The mutation's `scope.id`, or `undefined` if it has no scope.
*/
function scopeFor(mutation) {
	return mutation.options.scope?.id;
}
// node_modules/@tanstack/query-core/build/modern/queryCache.js
/**
* The `QueryCache` is the storage mechanism for TanStack Query. It stores all the data, meta
* information, and state of the queries it contains.
*
* Normally, you will not interact with the `QueryCache` directly and instead use a `QueryClient`
* for a specific cache. You can subscribe to it (inherited from `Subscribable`) to be informed of
* safe/known updates to the cache, such as queries being added, removed, or updated — updates made
* outside of the cache's own tracked mechanisms (e.g. mutating a query's state object directly) do
* not notify subscribers.
* @example
* ```ts
* const unsubscribe = queryCache.subscribe((event) => {
*   console.log(event.type, event.query)
* })
* ```
*/
var QueryCache = class extends Subscribable {
	#queries;
	constructor(config = {}) {
		super();
		this.config = config;
		this.#queries = /* @__PURE__ */ new Map();
	}
	/**
	* Returns the existing `Query` instance for the given options' `queryKey`/`queryHash`, or
	* builds and adds a new one to the cache if none exists yet. Used by framework adapters and
	* plugins (e.g. broadcast/persistence) that need to get-or-create a `Query` directly, bypassing
	* the reactive `QueryObserver` machinery.
	* @param client - The client the query belongs to, used to default its options.
	* @param options - The query options, including the `queryKey`. A new query is created with the
	* options defaulted by {@link QueryClient#defaultQueryOptions}.
	* @param state - The initial state of a newly created query, e.g. when hydrating. Ignored if the
	* query already exists.
	* @returns The existing or newly created query.
	* @example
	* ```ts
	* const queryCache = queryClient.getQueryCache()
	*
	* const query = queryCache.build(queryClient, {
	*   queryKey: ['posts'],
	*   queryFn: fetchPosts,
	* })
	* ```
	*/
	build(client, options, state) {
		const queryKey = options.queryKey;
		const queryHash = options.queryHash ?? hashQueryKeyByOptions(queryKey, options);
		let query = this.get(queryHash);
		if (!query) {
			query = new Query({
				client,
				queryKey,
				queryHash,
				options: client.defaultQueryOptions(options),
				state,
				defaultOptions: client.getQueryDefaults(queryKey)
			});
			this.add(query);
		}
		return query;
	}
	/**
	* Adds a query to the cache.
	* @internal
	* @param query - The query to add. If a query with the same hash is already cached, nothing
	* happens.
	*/
	add(query) {
		if (!this.#queries.has(query.queryHash)) {
			this.#queries.set(query.queryHash, query);
			this.notify({
				type: "added",
				query
			});
		}
	}
	/**
	* Destroys the given `Query` and removes it from the cache, notifying subscribers with a
	* `'removed'` event. A no-op if the query is no longer the one currently stored under its hash
	* (e.g. it was already replaced). Used by plugins (e.g. the broadcast client) that mirror
	* removals across `QueryCache` instances.
	* @param query - The query to remove.
	* @example
	* ```ts
	* const queryCache = queryClient.getQueryCache()
	* const query = queryCache.find({ queryKey: ['posts'] })
	*
	* if (query) {
	*   queryCache.remove(query)
	* }
	* ```
	*/
	remove(query) {
		if (this.#queries.get(query.queryHash) === query) {
			query.destroy();
			this.#queries.delete(query.queryHash);
			this.notify({
				type: "removed",
				query
			});
		}
	}
	/**
	* Removes all queries from the cache.
	* @example
	* ```ts
	* const queryCache = queryClient.getQueryCache()
	*
	* queryCache.clear()
	* ```
	*/
	clear() {
		notifyManager.batch(() => {
			this.getAll().forEach((query) => {
				this.remove(query);
			});
		});
	}
	/**
	* Returns the `Query` instance stored under the given `queryHash`, or `undefined` if none
	* exists. Unlike {@link QueryCache#find}, this looks up by the already-computed hash rather
	* than by `QueryFilters`. Used by plugins (e.g. broadcast/hydration) that already have a hash
	* to look up directly.
	* @param queryHash - The hash of the query to look up.
	* @returns The query stored under the hash, or `undefined`.
	* @example
	* ```ts
	* const queryCache = queryClient.getQueryCache()
	* const queryHash = hashKey(['posts'])
	*
	* const query = queryCache.get(queryHash)
	* ```
	*/
	get(queryHash) {
		return this.#queries.get(queryHash);
	}
	/**
	* Returns all queries within the cache.
	* @returns Every query in the cache.
	* @example
	* ```ts
	* const queryCache = queryClient.getQueryCache()
	*
	* const queries = queryCache.getAll()
	* ```
	*/
	getAll() {
		return [...this.#queries.values()];
	}
	/**
	* A slightly more advanced method that can be used to get an existing query instance from the
	* cache. This instance not only contains all the state for the query, but all of the instances,
	* and underlying guts of the query as well. If the query does not exist, `undefined` is
	* returned.
	*
	* This is not typically needed for most applications, but can come in handy when needing more
	* information about a query in rare scenarios (e.g. looking at `query.state.dataUpdatedAt` to
	* decide whether a query is fresh enough to be used as an initial value).
	* @param filters - The filters to match, including the required `queryKey`. `exact` defaults to
	* `true`.
	* @returns The first matching query, or `undefined`.
	* @see {@link QueryCache#findAll}
	* @example
	* ```ts
	* const queryCache = queryClient.getQueryCache()
	*
	* const query = queryCache.find({ queryKey: ['posts'] })
	* ```
	*/
	find(filters) {
		const defaultedFilters = {
			exact: true,
			...filters
		};
		return this.getAll().find((query) => matchQuery(defaultedFilters, query));
	}
	/**
	* An even more advanced method that can be used to get existing query instances from the cache
	* that partially match a query key. If no queries match, an empty array is returned.
	*
	* This is not typically needed for most applications, but can come in handy when needing more
	* information about queries in rare scenarios.
	* @param filters - The filters to match. Without filters, every query is returned.
	* @returns The matching queries.
	* @see {@link QueryCache#find}
	* @example
	* ```ts
	* const queryCache = queryClient.getQueryCache()
	*
	* const queries = queryCache.findAll({ queryKey: ['posts'] })
	* ```
	*/
	findAll(filters = {}) {
		const queries = this.getAll();
		return Object.keys(filters).length > 0 ? queries.filter((query) => matchQuery(filters, query)) : queries;
	}
	/**
	* Notifies every cache listener of an event, in one batch.
	* @internal
	* @param event - The event passed to every listener.
	*/
	notify(event) {
		notifyManager.batch(() => {
			this.listeners.forEach((listener) => {
				listener(event);
			});
		});
	}
	/**
	* Calls {@link Query#onFocus} on every cached query, in one batch.
	* @internal
	*/
	onFocus() {
		notifyManager.batch(() => {
			this.getAll().forEach((query) => {
				query.onFocus();
			});
		});
	}
	/**
	* Calls {@link Query#onOnline} on every cached query, in one batch.
	* @internal
	*/
	onOnline() {
		notifyManager.batch(() => {
			this.getAll().forEach((query) => {
				query.onOnline();
			});
		});
	}
};
// node_modules/@tanstack/query-core/build/modern/queryClient.js
/**
* `QueryClient` is used to interact with a cache of queries and mutations. It owns a
* `QueryCache` and a `MutationCache` (creating default ones if none are passed in) and holds
* the default options that are applied to queries and mutations created through it.
* @example
* ```ts
* const queryClient = new QueryClient({
*   defaultOptions: {
*     queries: {
*       staleTime: Infinity,
*     },
*   },
* })
*
* await queryClient.query({ queryKey: ['posts'], queryFn: fetchPosts })
* ```
*/
var QueryClient = class {
	#queryCache;
	#mutationCache;
	#defaultOptions;
	#queryDefaults;
	#mutationDefaults;
	#mountCount;
	#unsubscribeFocus;
	#unsubscribeOnline;
	constructor(config = {}) {
		this.#queryCache = config.queryCache || new QueryCache();
		this.#mutationCache = config.mutationCache || new MutationCache();
		this.#defaultOptions = config.defaultOptions || {};
		this.#queryDefaults = /* @__PURE__ */ new Map();
		this.#mutationDefaults = /* @__PURE__ */ new Map();
		this.#mountCount = 0;
	}
	/**
	* Called by a framework adapter's `QueryClientProvider`-equivalent when it mounts, to start
	* listening for focus/online events and resume paused mutations. Ref-counted via an internal
	* mount count, so nested or multiple providers sharing the same `QueryClient` don't tear down
	* the shared listeners until the last one unmounts.
	*/
	mount() {
		this.#mountCount++;
		if (this.#mountCount !== 1) return;
		this.#unsubscribeFocus = focusManager.subscribe(async (focused) => {
			if (focused) {
				await this.resumePausedMutations();
				this.#queryCache.onFocus();
			}
		});
		this.#unsubscribeOnline = onlineManager.subscribe(async (online) => {
			if (online) {
				await this.resumePausedMutations();
				this.#queryCache.onOnline();
			}
		});
	}
	/**
	* The inverse of {@link QueryClient#mount} — called by a framework adapter's
	* `QueryClientProvider`-equivalent when it unmounts. Only tears down the focus/online
	* listeners once the mount count returns to `0`.
	*/
	unmount() {
		this.#mountCount--;
		if (this.#mountCount !== 0) return;
		this.#unsubscribeFocus?.();
		this.#unsubscribeFocus = void 0;
		this.#unsubscribeOnline?.();
		this.#unsubscribeOnline = void 0;
	}
	/**
	* Returns the number of queries in the cache that are currently fetching, optionally
	* matching a set of filters. This includes background-fetching, loading new pages, and
	* loading more infinite query results.
	* @param filters - Narrows down which fetching queries are counted. Without filters, every
	* fetching query is counted.
	* @returns The number of matching queries whose `fetchStatus` is `'fetching'`.
	* @example
	* ```ts
	* if (queryClient.isFetching()) {
	*   console.log('At least one query is fetching!')
	* }
	* ```
	*/
	isFetching(filters) {
		return this.#queryCache.findAll({
			...filters,
			fetchStatus: "fetching"
		}).length;
	}
	/**
	* Returns the number of mutations in the cache that are currently pending, optionally
	* matching a set of filters.
	* @param filters - Narrows down which pending mutations are counted. Without filters, every
	* pending mutation is counted.
	* @returns The number of matching mutations whose `status` is `'pending'`.
	* @example
	* ```ts
	* if (queryClient.isMutating()) {
	*   console.log('At least one mutation is pending!')
	* }
	* ```
	*/
	isMutating(filters) {
		return this.#mutationCache.findAll({
			...filters,
			status: "pending"
		}).length;
	}
	/**
	* Imperative (non-reactive) way to retrieve data for a QueryKey.
	* Should only be used in callbacks or functions where reading the latest data is necessary, e.g. for optimistic updates.
	*
	* Hint: Do not use this function inside a component, because it won't receive updates.
	* Use `useQuery` to create a `QueryObserver` that subscribes to changes.
	* @param queryKey - The query key of the query to read.
	* @returns The cached data for the query, or `undefined` if no query with this key has been observed yet.
	* @see {@link QueryClient#getQueriesData}
	*/
	getQueryData(queryKey) {
		const options = this.defaultQueryOptions({ queryKey });
		return this.#queryCache.get(options.queryHash)?.state.data;
	}
	/**
	* Returns the cached data of a query, or fetches it if there is none. With `revalidateIfStale`,
	* stale cached data is also refetched in the background.
	* @param options - The query options. If the query has no cached data yet, it is fetched with
	* these options.
	* @returns A promise that resolves to the cached data, or to the fetched data if nothing was
	* cached yet.
	* @deprecated Use queryClient.query({ ...options, staleTime: 'static' }) instead. This method will be removed in the next major version.
	*/
	ensureQueryData(options) {
		const defaultedOptions = this.defaultQueryOptions(options);
		const query = this.#queryCache.build(this, defaultedOptions);
		const cachedData = query.state.data;
		if (cachedData === void 0) return this.fetchQuery(options);
		if (options.revalidateIfStale && query.isStaleByTime(resolveQueryValue(defaultedOptions.staleTime, query))) this.prefetchQuery(defaultedOptions);
		return Promise.resolve(cachedData);
	}
	/**
	* Imperative (non-reactive) way to retrieve the cached data of multiple queries at once.
	* Only queries matching the given filters are returned; if none match, an empty array is
	* returned.
	*
	* Because the matched queries can hold data of different shapes (e.g. a broad filter can match
	* queries with unrelated data types), the `TQueryFnData` generic defaults to `unknown` rather
	* than being inferred. Passing a more specific type is a convenience for call sites that know
	* every matched query holds the same shape — it is not checked against the actual cache
	* contents.
	* @param filters - The filters that select which queries to read.
	* @returns An array of query key and data pairs. The data is `undefined` for a query with no cached data.
	* @see {@link QueryClient#getQueryData}
	* @example
	* ```ts
	* const data = queryClient.getQueriesData({ queryKey: ['posts'] })
	* ```
	*/
	getQueriesData(filters) {
		return this.#queryCache.findAll(filters).map(({ queryKey, state }) => {
			return [queryKey, state.data];
		});
	}
	/**
	* Synchronous way to immediately update a query's cached data. If the updater (or the value
	* passed) resolves to `undefined`, the cache is left untouched and no query is created;
	* otherwise, if the query does not exist yet, it will be created. To update multiple queries
	* at once by partially matching query keys, use {@link QueryClient#setQueriesData} instead.
	*
	* Updates must be performed immutably: do not mutate `oldData`, or data previously retrieved
	* via {@link QueryClient#getQueryData}, in place.
	* @param queryKey - The query key to set data for.
	* @param updater - Either the new data, or a function that receives the current data (which
	* may be `undefined`) and returns the new data.
	* @param options - Set `updatedAt` to override the timestamp the written data is recorded with.
	* @returns The data that was written, or `undefined` if the updater returned `undefined` — in that case
	* the write is skipped and the cache is left unchanged.
	* @example
	* ```ts
	* queryClient.setQueryData(['posts'], newPosts)
	*
	* // Or, using an updater function that receives the current data:
	* queryClient.setQueryData(['posts'], (oldPosts) => [...oldPosts, newPost])
	* ```
	*/
	setQueryData(queryKey, updater, options) {
		const defaultedOptions = this.defaultQueryOptions({ queryKey });
		const prevData = this.#queryCache.get(defaultedOptions.queryHash)?.state.data;
		const data = functionalUpdate(updater, prevData);
		if (data === void 0) return;
		return this.#queryCache.build(this, defaultedOptions).setData(data, {
			...options,
			manual: true
		});
	}
	/**
	* Synchronous way to immediately update the cached data of multiple queries at once, using
	* filters or partial query key matching. Only queries that already exist and match the given
	* filters are updated; no new cache entries are created. Internally this calls
	* {@link QueryClient#setQueryData} for each matching query.
	* @param filters - The filters that select which existing queries to update.
	* @param updater - Either the new data, or a function that receives each matched query's current
	* data (which may be `undefined`) and returns the new data.
	* @param options - Set `updatedAt` to override the timestamp the written data is recorded with.
	* @returns One `[queryKey, data]` tuple per matched query, in the same shape and with the same
	* `undefined` case as {@link QueryClient#setQueryData}.
	* @example
	* ```ts
	* queryClient.setQueriesData({ queryKey: ['posts'] }, (oldPosts) =>
	*   oldPosts ? oldPosts.filter((post) => post.id !== deletedId) : oldPosts,
	* )
	* ```
	*/
	setQueriesData(filters, updater, options) {
		return notifyManager.batch(() => this.#queryCache.findAll(filters).map(({ queryKey }) => [queryKey, this.setQueryData(queryKey, updater, options)]));
	}
	/**
	* Imperative (non-reactive) way to retrieve an existing query's state. If the query does not
	* exist, `undefined` is returned.
	* @param queryKey - The query key of the query to read.
	* @returns The query's state, or `undefined` if no query with this key exists.
	* @example
	* ```ts
	* const state = queryClient.getQueryState(['posts'])
	* console.log(state?.dataUpdatedAt)
	* ```
	*/
	getQueryState(queryKey) {
		const options = this.defaultQueryOptions({ queryKey });
		return this.#queryCache.get(options.queryHash)?.state;
	}
	/**
	* Removes queries from the cache that match the given filters. Unlike
	* {@link QueryClient#invalidateQueries} or {@link QueryClient#refetchQueries}, this removes
	* matching queries from the cache instead of refetching them. Without filters, every query in
	* the cache is removed.
	* @param filters - The filters that select which queries to remove. Without filters, every query
	* is removed.
	* @example
	* ```ts
	* queryClient.removeQueries({ queryKey: ['posts'], exact: true })
	* ```
	*/
	removeQueries(filters) {
		const queryCache = this.#queryCache;
		notifyManager.batch(() => {
			queryCache.findAll(filters).forEach((query) => {
				queryCache.remove(query);
			});
		});
	}
	/**
	* Resets queries matching the given filters back to their initial state (e.g. any
	* `initialData`), notifying subscribers rather than removing them. Active queries among the
	* matched set are then refetched, and the returned promise resolves once that refetch settles.
	* @param filters - The filters that select which queries to reset. Without filters, every query
	* is reset.
	* @param options - Passed to the refetch of the active matched queries, e.g. `cancelRefetch` and
	* `throwOnError`.
	* @returns A promise that resolves once the refetch of the active matched queries settles.
	* @example
	* ```ts
	* await queryClient.resetQueries({ queryKey: ['posts'], exact: true })
	* ```
	*/
	resetQueries(filters, options) {
		const queryCache = this.#queryCache;
		return notifyManager.batch(() => {
			const matched = queryCache.findAll(filters);
			const queriesToRefetch = new Set(matched);
			matched.forEach((query) => {
				query.reset();
			});
			return this.refetchQueries({
				type: "active",
				predicate: (query) => queriesToRefetch.has(query)
			}, options);
		});
	}
	/**
	* Cancels outgoing fetches for queries matching the given filters. Most useful when performing
	* optimistic updates, since any outgoing refetch that resolves afterwards would otherwise
	* overwrite the optimistic update. By default (`revert: true`), a cancelled query's data is
	* reverted to its state before the outgoing fetch started.
	*
	* The returned promise never rejects, even if individual cancellations fail.
	* @param filters - The filters that select which queries to cancel. Without filters, every query
	* is cancelled.
	* @param cancelOptions - Passed to each matched query's cancellation. `revert` defaults to
	* `true`.
	* @returns A promise that resolves once every cancellation has settled.
	* @example
	* ```ts
	* await queryClient.cancelQueries({ queryKey: ['posts'], exact: true })
	* ```
	*/
	cancelQueries(filters, cancelOptions = {}) {
		const defaultedCancelOptions = {
			revert: true,
			...cancelOptions
		};
		const promises = notifyManager.batch(() => this.#queryCache.findAll(filters).map((query) => query.cancel(defaultedCancelOptions)));
		return Promise.all(promises).then(noop).catch(noop);
	}
	/**
	* Marks queries matching the given filters as invalidated. Unlike
	* {@link QueryClient#removeQueries}, invalidated queries stay in the cache.
	*
	* Unless `filters.refetchType` is `'none'`, matching queries are then refetched via
	* {@link QueryClient#refetchQueries}, using `filters.refetchType` if set, otherwise
	* `filters.type`, otherwise `'active'`.
	* @param filters - The filters that select which queries to invalidate, plus `refetchType` to
	* control which of them to refetch afterwards. Without filters, every query is invalidated.
	* @param options - Passed to {@link QueryClient#refetchQueries}, e.g. `cancelRefetch` and
	* `throwOnError`.
	* @returns A promise that resolves once the refetch settles, or immediately if `refetchType` is
	* `'none'`.
	* @example
	* ```ts
	* await queryClient.invalidateQueries({ queryKey: ['posts'], refetchType: 'active' })
	* ```
	*/
	invalidateQueries(filters, options = {}) {
		return notifyManager.batch(() => {
			this.#queryCache.findAll(filters).forEach((query) => {
				query.invalidate();
			});
			if (filters?.refetchType === "none") return Promise.resolve();
			return this.refetchQueries({
				...filters,
				type: filters?.refetchType ?? filters?.type ?? "active"
			}, options);
		});
	}
	/**
	* Refetches queries matching the given filters, regardless of whether they are stale. Without
	* filters, every query in the cache is refetched. Queries that are disabled, or static (only
	* have observers with a static `staleTime`), are never refetched.
	*
	* By default (`cancelRefetch: true`), a currently running fetch is cancelled before the new
	* one starts. The returned promise does not reject on individual query failures unless
	* `throwOnError` is `true`.
	*
	* Initially paused fetches do not delay the returned promise. Their later errors are handled
	* even when `throwOnError` is `true`.
	* @param filters - The filters that select which queries to refetch. Without filters, every query
	* in the cache is included.
	* @param options - Set `cancelRefetch` to `false` to keep a running fetch instead of cancelling
	* it, and `throwOnError` to `true` to reject when a refetch that was not initially paused fails.
	* @returns A promise that resolves once all matching refetches that were not initially paused
	* have settled.
	* @example
	* ```ts
	* // refetch all active queries partially matching a query key:
	* await queryClient.refetchQueries({ queryKey: ['posts'], type: 'active' })
	* ```
	*/
	refetchQueries(filters, options = {}) {
		const fetchOptions = {
			...options,
			cancelRefetch: options.cancelRefetch ?? true
		};
		const promises = notifyManager.batch(() => this.#queryCache.findAll(filters).filter((query) => !query.isDisabled() && !query.isStatic()).map((query) => {
			let promise = query.fetch(void 0, fetchOptions);
			const isPaused = query.state.fetchStatus === "paused";
			if (!fetchOptions.throwOnError || isPaused) promise = promise.catch(noop);
			return isPaused ? Promise.resolve() : promise;
		}));
		return Promise.all(promises).then(noop);
	}
	/**
	* Asynchronous method to fetch and cache a query, resolving with the data or throwing with
	* the error.
	*
	* If the query already exists in the cache and its data is not stale (per the given
	* `staleTime`), the cached data is returned without fetching. Otherwise, the query is fetched
	* and the promise resolves once the fetch settles. If a `select` function is provided, it is
	* applied to the data in both cases (cached or freshly fetched) before it is returned.
	*
	* Unlike a reactive observer, retries are disabled by default here (`retry: false`) unless
	* explicitly configured, since there is no component to catch a thrown error and retry through
	* re-render.
	*
	* The accepted options are `QueryObserverOptions` minus the fields that only make sense for a
	* reactive observer — `enabled`, `refetchInterval`, `refetchIntervalInBackground`,
	* `refetchOnWindowFocus`, `refetchOnReconnect`, `refetchOnMount`, `retryOnMount`,
	* `notifyOnChangeProps`, `throwOnError`, `suspense`, and `placeholderData` are not part of this
	* method's options.
	*
	* This method replaces the deprecated `fetchQuery`, and — combined with
	* `{ staleTime: 'static' }` — the deprecated `ensureQueryData`.
	* @param options - The query options, including the `queryKey` and the `queryFn` used if the
	* query needs to fetch.
	* @returns A promise that resolves to the data, or to the result of `select` if provided. It
	* rejects with the error from the fetch or from `select`.
	* @example
	* ```ts
	* try {
	*   const data = await queryClient.query({ queryKey, queryFn, staleTime: 10000 })
	* } catch (error) {
	*   console.log(error)
	* }
	* ```
	*/
	async query(options) {
		const defaultedOptions = this.defaultQueryOptions(options);
		if (defaultedOptions.retry === void 0) defaultedOptions.retry = false;
		const query = this.#queryCache.build(this, defaultedOptions);
		const queryData = query.isStaleByTime(resolveQueryValue(defaultedOptions.staleTime, query)) ? await query.fetch(defaultedOptions) : query.state.data;
		const select = defaultedOptions.select;
		if (select) return select(queryData);
		return queryData;
	}
	/**
	* Fetches and caches a query, or returns its cached data if it isn't stale. Unlike in observers,
	* the fetch isn't retried unless `retry` is set.
	* @param options - The query options, including the `queryKey` and the `queryFn` used if the
	* query needs to fetch.
	* @returns A promise that resolves to the cached or fetched data, or rejects with the fetch
	* error.
	* @deprecated Use queryClient.query(options) instead. This method will be removed in the next major version.
	*/
	fetchQuery(options) {
		const defaultedOptions = this.defaultQueryOptions(options);
		if (defaultedOptions.retry === void 0) defaultedOptions.retry = false;
		const query = this.#queryCache.build(this, defaultedOptions);
		return query.isStaleByTime(resolveQueryValue(defaultedOptions.staleTime, query)) ? query.fetch(defaultedOptions) : Promise.resolve(query.state.data);
	}
	/**
	* Fetches and caches a query like {@link QueryClient#fetchQuery}, but ignores the result and any
	* error.
	* @param options - The query options, including the `queryKey` and the `queryFn` used if the
	* query needs to fetch.
	* @returns A promise that resolves once the fetch settles. It never rejects.
	* @deprecated Use queryClient.query(options) instead. You can swallow errors with `.catch(noop)`. This method will be removed in the next major version.
	*/
	prefetchQuery(options) {
		return this.fetchQuery(options).then(noop).catch(noop);
	}
	/**
	* Asynchronous method to fetch and cache an infinite query, resolving with an
	* {@link InfiniteData} object or throwing with the error.
	*
	* Requires `initialPageParam` and `getNextPageParam`. Use `pages` to specify how many
	* pages to fetch. If you omit `pages`, the client fetches up to the number of cached
	* pages, or one page if the cache has no pages.
	*
	* This method replaces the deprecated `fetchInfiniteQuery`, and — combined with
	* `{ staleTime: 'static' }` — the deprecated `ensureInfiniteQueryData`.
	* @param options - The query to fetch and the options that control which pages to fetch.
	* @returns A promise that resolves to the {@link InfiniteData}, or to the result of `select` if
	* provided. It rejects with the error from the fetch or from `select`.
	* @example
	* ```ts
	* try {
	*   const data = await queryClient.infiniteQuery({
	*     queryKey,
	*     queryFn,
	*     initialPageParam: 0,
	*     getNextPageParam: (lastPage) => lastPage.nextCursor,
	*   })
	*   console.log(data.pages)
	* } catch (error) {
	*   console.log(error)
	* }
	* ```
	*/
	infiniteQuery(options) {
		options._type = "infinite";
		return this.query(options);
	}
	/**
	* Fetches and caches an infinite query, or returns its cached data if it isn't stale.
	* @param options - The infinite query options, including `initialPageParam` and `getNextPageParam`.
	* @returns A promise that resolves to the cached or fetched {@link InfiniteData}, or rejects with
	* the fetch error.
	* @deprecated Use queryClient.infiniteQuery(options) instead. This method will be removed in the next major version.
	*/
	fetchInfiniteQuery(options) {
		options._type = "infinite";
		return this.fetchQuery(options);
	}
	/**
	* Fetches and caches an infinite query like {@link QueryClient#fetchInfiniteQuery}, but ignores
	* the result and any error.
	* @param options - The infinite query options, including `initialPageParam` and `getNextPageParam`.
	* @returns A promise that resolves once the fetch settles. It never rejects.
	* @deprecated Use queryClient.infiniteQuery(options) instead. You can swallow errors with `.catch(noop)`. This method will be removed in the next major version.
	*/
	prefetchInfiniteQuery(options) {
		return this.fetchInfiniteQuery(options).then(noop).catch(noop);
	}
	/**
	* Returns the cached data of an infinite query, or fetches it if there is none. With
	* `revalidateIfStale`, stale cached data is also refetched in the background.
	* @param options - The infinite query options, including `initialPageParam` and `getNextPageParam`.
	* @returns A promise that resolves to the cached {@link InfiniteData}, or to the fetched data if
	* nothing was cached yet.
	* @deprecated Use queryClient.infiniteQuery({ ...options, staleTime: 'static' }) instead. This method will be removed in the next major version.
	*/
	ensureInfiniteQueryData(options) {
		options._type = "infinite";
		return this.ensureQueryData(options);
	}
	/**
	* Resumes mutations that were paused because there was no network connection. Does nothing
	* (resolving immediately) if the client is currently offline.
	* @returns A promise that resolves once the resumed mutations have settled.
	* @example
	* ```ts
	* import { QueryClient } from '@tanstack/query-core'
	*
	* const queryClient = new QueryClient()
	* await queryClient.resumePausedMutations()
	* ```
	*/
	resumePausedMutations() {
		if (onlineManager.isOnline()) return this.#mutationCache.resumePausedMutations();
		return Promise.resolve();
	}
	/**
	* Returns the query cache this client is connected to.
	* @returns The {@link QueryCache} instance.
	* @example
	* ```ts
	* import { QueryClient } from '@tanstack/query-core'
	*
	* const queryClient = new QueryClient()
	* const queryCache = queryClient.getQueryCache()
	* const queries = queryCache.findAll({ queryKey: ['posts'] })
	* ```
	*/
	getQueryCache() {
		return this.#queryCache;
	}
	/**
	* Returns the mutation cache this client is connected to.
	* @returns The {@link MutationCache} instance.
	* @example
	* ```ts
	* import { QueryClient } from '@tanstack/query-core'
	*
	* const queryClient = new QueryClient()
	* const mutationCache = queryClient.getMutationCache()
	* const mutations = mutationCache.findAll({ status: 'pending' })
	* ```
	*/
	getMutationCache() {
		return this.#mutationCache;
	}
	/**
	* Returns the default options that were set when creating the client, or via
	* {@link QueryClient#setDefaultOptions}.
	* @returns The client's current default options.
	* @example
	* ```ts
	* import { QueryClient } from '@tanstack/query-core'
	*
	* const queryClient = new QueryClient()
	* const defaultOptions = queryClient.getDefaultOptions()
	* ```
	*/
	getDefaultOptions() {
		return this.#defaultOptions;
	}
	/**
	* Dynamically sets the default options for this client, overwriting any previously defined
	* default options.
	* @param options - The new default options for queries and mutations.
	* @see {@link QueryClient#getDefaultOptions}
	* @example
	* ```ts
	* import { QueryClient } from '@tanstack/query-core'
	*
	* const queryClient = new QueryClient()
	* queryClient.setDefaultOptions({
	*   queries: {
	*     staleTime: Infinity,
	*   },
	* })
	* ```
	*/
	setDefaultOptions(options) {
		this.#defaultOptions = options;
	}
	/**
	* Sets default options for queries whose query key partially matches the given `queryKey`.
	*
	* If several registered query defaults match a given query key, they are merged together in
	* registration order by {@link QueryClient#getQueryDefaults}, so register defaults from the
	* most generic key to the least generic one — more specific defaults should be registered
	* after more generic ones so they take precedence.
	* @param queryKey - The query key that query keys are partially matched against.
	* @param options - The default options applied to matching queries.
	* @example
	* ```ts
	* queryClient.setQueryDefaults(['posts'], { queryFn: fetchPosts })
	*
	* await queryClient.query({ queryKey: ['posts'] })
	* ```
	*/
	setQueryDefaults(queryKey, options) {
		this.#queryDefaults.set(hashKey(queryKey), {
			queryKey,
			defaultOptions: options
		});
	}
	/**
	* Returns the default options registered for queries whose query key partially matches the
	* given `queryKey`, via {@link QueryClient#setQueryDefaults}. If multiple registered defaults
	* match, they are merged together in registration order.
	* @param queryKey - The query key to look up registered defaults for.
	* @returns The merged default options of every registration that matches, or an empty object if
	* none match.
	* @example
	* ```ts
	* const defaultOptions = queryClient.getQueryDefaults(['posts'])
	* ```
	*/
	getQueryDefaults(queryKey) {
		const defaults = [...this.#queryDefaults.values()];
		const result = {};
		defaults.forEach((queryDefault) => {
			if (partialMatchKey(queryKey, queryDefault.queryKey)) Object.assign(result, queryDefault.defaultOptions);
		});
		return result;
	}
	/**
	* Sets default options for mutations whose mutation key partially matches the given
	* `mutationKey`. As with {@link QueryClient#setQueryDefaults}, the order of registration
	* matters when several registered defaults match the same mutation key.
	* @param mutationKey - The mutation key that mutation keys are partially matched against.
	* @param options - The default options applied to matching mutations.
	* @see {@link QueryClient#getMutationDefaults}
	* @example
	* ```ts
	* queryClient.setMutationDefaults(['addPost'], { mutationFn: addPost })
	* ```
	*/
	setMutationDefaults(mutationKey, options) {
		this.#mutationDefaults.set(hashKey(mutationKey), {
			mutationKey,
			defaultOptions: options
		});
	}
	/**
	* Returns the default options registered for mutations whose mutation key partially matches
	* the given `mutationKey`, via {@link QueryClient#setMutationDefaults}. If multiple registered
	* defaults match, they are merged together in registration order.
	* @param mutationKey - The mutation key to look up registered defaults for.
	* @returns The merged default options of every registration that matches, or an empty object if
	* none match.
	* @example
	* ```ts
	* const defaultOptions = queryClient.getMutationDefaults(['addPost'])
	* ```
	*/
	getMutationDefaults(mutationKey) {
		const defaults = [...this.#mutationDefaults.values()];
		const result = {};
		defaults.forEach((queryDefault) => {
			if (partialMatchKey(mutationKey, queryDefault.mutationKey)) Object.assign(result, queryDefault.defaultOptions);
		});
		return result;
	}
	/**
	* Called by framework adapters (e.g. inside `useQuery`) to resolve the options passed by the
	* caller into their final, defaulted form: merging the client's own `defaultOptions.queries`,
	* then `queryClient.setQueryDefaults` for the given `queryKey`, then the caller's options on
	* top. A no-op if the options are already defaulted (`_defaulted: true`).
	* @param options - The query options passed by the caller.
	* @returns The defaulted options, with `queryHash` and dependent defaults (e.g.
	* `refetchOnReconnect`) filled in.
	*/
	defaultQueryOptions(options) {
		if (options._defaulted) return options;
		const defaultedOptions = {
			...this.#defaultOptions.queries,
			...this.getQueryDefaults(options.queryKey),
			...options,
			_defaulted: true
		};
		if (!defaultedOptions.queryHash) defaultedOptions.queryHash = hashQueryKeyByOptions(defaultedOptions.queryKey, defaultedOptions);
		if (defaultedOptions.refetchOnReconnect === void 0) defaultedOptions.refetchOnReconnect = defaultedOptions.networkMode !== "always";
		if (defaultedOptions.throwOnError === void 0) defaultedOptions.throwOnError = !!defaultedOptions.suspense;
		if (!defaultedOptions.networkMode && defaultedOptions.persister) defaultedOptions.networkMode = "offlineFirst";
		if (defaultedOptions.queryFn === skipToken) defaultedOptions.enabled = false;
		return defaultedOptions;
	}
	/**
	* The mutation counterpart of {@link QueryClient#defaultQueryOptions}. Called by framework
	* adapters (e.g. inside `useMutation`) to merge the client's `defaultOptions.mutations`, then
	* `queryClient.setMutationDefaults` for the given `mutationKey`, then the caller's options on
	* top. A no-op if the options are already defaulted (`_defaulted: true`).
	* @param options - The mutation options passed by the caller.
	* @returns The defaulted options.
	*/
	defaultMutationOptions(options) {
		if (options?._defaulted) return options;
		return {
			...this.#defaultOptions.mutations,
			...options?.mutationKey && this.getMutationDefaults(options.mutationKey),
			...options,
			_defaulted: true
		};
	}
	/**
	* Clears both the query cache and the mutation cache this client is connected to.
	* This clears their garbage collection timers and cancels in-flight query fetches.
	* Running mutations continue to execute.
	* @example
	* ```ts
	* import { QueryClient } from '@tanstack/query-core'
	*
	* const queryClient = new QueryClient()
	* queryClient.clear()
	* ```
	*/
	clear() {
		this.#queryCache.clear();
		this.#mutationCache.clear();
	}
};
// src/cache/indexedDbCache.ts
var import_react = /* @__PURE__ */ __toESM(require_react(), 1);
var CACHE_DB_NAME = "maidanlive_query_cache_v1";
var CACHE_STORE_NAME = "records";
var BLOCKED_ROOTS = /* @__PURE__ */ new Set([
	"currentUser",
	"userPrivate",
	"admin",
	"chat",
	"notifications",
	"community",
	"following"
]);
var ALLOWLISTED_ROOT_TTLS = {
	matches: 18e4,
	tournaments: 6e5,
	teams: 9e5,
	players: 9e5,
	academies: 12e5,
	sponsors: 9e5,
	leaderboards: 3e5,
	venues: 12e5,
	userProfile: 3e5
};
function extractScopeFromKey(queryKey) {
	for (const part of queryKey) if (typeof part === "string") {
		if (part.startsWith("cust:") || part.startsWith("admin:") || part === "pub") return part;
	}
	return "pub";
}
function getPersistencePolicy(queryKey) {
	if (!Array.isArray(queryKey) || queryKey.length === 0) return null;
	const root = String(queryKey[0] || "");
	if (!root || BLOCKED_ROOTS.has(root)) return null;
	for (const part of queryKey) {
		if (typeof part === "string" && part.startsWith("admin:")) return null;
		if (part && typeof part === "object" && part.adminView) return null;
	}
	if (root === "userProfile" && (queryKey[1] === "followers" || queryKey[1] === "following")) return null;
	const ttlMs = ALLOWLISTED_ROOT_TTLS[root];
	if (!ttlMs) return null;
	return {
		ttlMs,
		scope: extractScopeFromKey(queryKey)
	};
}
function serializeQueryKey(queryKey) {
	return JSON.stringify(queryKey);
}
function getIndexedDbApi() {
	if (typeof window !== "undefined" && window.indexedDB) return window.indexedDB;
	if (typeof globalThis !== "undefined" && globalThis.indexedDB) return globalThis.indexedDB || null;
	return null;
}
function openCacheDb() {
	const idb = getIndexedDbApi();
	if (!idb) return Promise.resolve(null);
	return new Promise((resolve) => {
		try {
			const req = idb.open(CACHE_DB_NAME, 1);
			req.onupgradeneeded = () => {
				const db = req.result;
				if (!db.objectStoreNames.contains("records")) {
					const store = db.createObjectStore(CACHE_STORE_NAME, { keyPath: "key" });
					store.createIndex("lastAccessedAt", "lastAccessedAt", { unique: false });
					store.createIndex("expiresAt", "expiresAt", { unique: false });
				}
			};
			req.onsuccess = () => resolve(req.result);
			req.onerror = () => resolve(null);
			req.onblocked = () => resolve(null);
		} catch {
			resolve(null);
		}
	});
}
function txDone(tx) {
	return new Promise((resolve) => {
		tx.oncomplete = () => resolve();
		tx.onerror = () => resolve();
		tx.onabort = () => resolve();
	});
}
function estimateByteSize(value) {
	try {
		const str = JSON.stringify(value);
		return typeof str === "string" ? str.length * 2 : 180001;
	} catch {
		return 180001;
	}
}
async function persistQueryRecord(queryKey, data, updatedAt = Date.now()) {
	if (data === void 0) return false;
	const policy = getPersistencePolicy(queryKey);
	if (!policy) return false;
	const byteSize = estimateByteSize(data);
	if (byteSize > 18e4) return false;
	const db = await openCacheDb();
	if (!db) return false;
	const now = Date.now();
	const record = {
		key: serializeQueryKey(queryKey),
		queryKey,
		scope: policy.scope,
		data,
		updatedAt,
		expiresAt: now + policy.ttlMs,
		lastAccessedAt: now,
		schemaVersion: 1,
		byteSize
	};
	try {
		const tx = db.transaction(CACHE_STORE_NAME, "readwrite");
		tx.objectStore(CACHE_STORE_NAME).put(record);
		await txDone(tx);
		await pruneExpiredAndExcessRecords(db);
		return true;
	} catch {
		return false;
	} finally {
		db.close();
	}
}
async function readStoreRecords(db) {
	return new Promise((resolve) => {
		try {
			const req = db.transaction(CACHE_STORE_NAME, "readonly").objectStore(CACHE_STORE_NAME).getAll();
			req.onsuccess = () => {
				resolve(Array.isArray(req.result) ? req.result : []);
			};
			req.onerror = () => resolve([]);
		} catch {
			resolve([]);
		}
	});
}
async function pruneExpiredAndExcessRecords(existingDb) {
	const db = existingDb || await openCacheDb();
	if (!db) return;
	try {
		const all = await readStoreRecords(db);
		const now = Date.now();
		const expiredOrInvalidKeys = [];
		const valid = [];
		for (const item of all) if (!item || typeof item.key !== "string" || item.schemaVersion !== 1 || typeof item.expiresAt !== "number" || item.expiresAt <= now || !Array.isArray(item.queryKey)) {
			if (item?.key) expiredOrInvalidKeys.push(item.key);
		} else valid.push(item);
		if (valid.length > 60) {
			valid.sort((a, b) => (a.lastAccessedAt || 0) - (b.lastAccessedAt || 0));
			const excessCount = valid.length - 60;
			for (let i = 0; i < excessCount; i += 1) expiredOrInvalidKeys.push(valid[i].key);
		}
		if (expiredOrInvalidKeys.length > 0) {
			const tx = db.transaction(CACHE_STORE_NAME, "readwrite");
			const store = tx.objectStore(CACHE_STORE_NAME);
			for (const k of expiredOrInvalidKeys) store.delete(k);
			await txDone(tx);
		}
	} catch {} finally {
		if (!existingDb) db.close();
	}
}
async function readAllValidPersistedRecords() {
	const db = await openCacheDb();
	if (!db) return [];
	try {
		const all = await readStoreRecords(db);
		const now = Date.now();
		const valid = [];
		const invalidKeys = [];
		for (const item of all) {
			const isSchemaOk = item && item.schemaVersion === 1;
			const isNotExpired = typeof item?.expiresAt === "number" && item.expiresAt > now;
			const isPolicyAllowed = Array.isArray(item?.queryKey) && getPersistencePolicy(item.queryKey) !== null;
			if (isSchemaOk && isNotExpired && isPolicyAllowed && item.data !== void 0) valid.push(item);
			else if (typeof item?.key === "string") invalidKeys.push(item.key);
		}
		if (invalidKeys.length > 0) {
			const tx = db.transaction(CACHE_STORE_NAME, "readwrite");
			const store = tx.objectStore(CACHE_STORE_NAME);
			for (const k of invalidKeys) store.delete(k);
			await txDone(tx);
		}
		return valid;
	} catch {
		return [];
	} finally {
		db.close();
	}
}
async function clearPersistedScopeCaches(userId, portal) {
	const db = await openCacheDb();
	if (!db) return;
	try {
		const all = await readStoreRecords(db);
		const targetPrefix = portal === "admin" ? "admin:" : portal === "customer" ? "cust:" : "";
		const exactTarget = userId && portal ? `${portal === "admin" ? "admin" : "cust"}:${userId}` : userId ? [`cust:${userId}`, `admin:${userId}`] : null;
		const keysToDelete = [];
		for (const item of all) {
			if (!item?.key) continue;
			const scope = item.scope || extractScopeFromKey(item.queryKey || []);
			if (exactTarget) {
				if (Array.isArray(exactTarget) ? exactTarget.includes(scope) : scope === exactTarget) keysToDelete.push(item.key);
			} else if (targetPrefix) {
				if (scope.startsWith(targetPrefix)) keysToDelete.push(item.key);
			} else if (scope !== "pub") keysToDelete.push(item.key);
		}
		if (keysToDelete.length > 0) {
			const tx = db.transaction(CACHE_STORE_NAME, "readwrite");
			const store = tx.objectStore(CACHE_STORE_NAME);
			for (const k of keysToDelete) store.delete(k);
			await txDone(tx);
		}
	} catch {} finally {
		db.close();
	}
}
// src/cache/queryClient.ts
var appQueryClient = new QueryClient({ defaultOptions: {
	queries: {
		staleTime: 3e4,
		gcTime: 6e5,
		retry: 1,
		retryDelay: (attempt) => Math.min(1e3 * 2 ** attempt, 6e3),
		refetchOnWindowFocus: false,
		refetchOnReconnect: true,
		networkMode: "offlineFirst"
	},
	mutations: { retry: 0 }
} });
var persistenceStarted = false;
var pendingPersistMap = /* @__PURE__ */ new Map();
var persistFlushTimer = null;
function flushPendingPersists() {
	persistFlushTimer = null;
	const entries = Array.from(pendingPersistMap.values());
	pendingPersistMap.clear();
	for (const item of entries) persistQueryRecord(item.queryKey, item.data, item.updatedAt);
}
function schedulePersist(queryKey, data, updatedAt) {
	if (!getPersistencePolicy(queryKey) || data === void 0) return;
	const keyStr = serializeQueryKey(queryKey);
	pendingPersistMap.set(keyStr, {
		queryKey,
		data,
		updatedAt
	});
	if (persistFlushTimer !== null) return;
	persistFlushTimer = window.setTimeout(flushPendingPersists, 350);
}
function mergeHydratedMatchData(queryKey, existingData, hydratedData) {
	if (!existingData) return hydratedData;
	if (queryKey[0] === "matches" && queryKey[1] === "detail") {
		const existing = existingData;
		const incoming = hydratedData;
		if (!existing?.score) return existingData;
		return {
			...existing,
			score: pickFresherScore(existing.score, incoming?.score || null)
		};
	}
	if (queryKey[0] === "matches" && queryKey[1] === "list" && Array.isArray(existingData)) {
		const existingList = existingData;
		const incomingMap = new Map((Array.isArray(hydratedData) ? hydratedData : []).map((s) => [s.id || s._id, s]));
		return existingList.map((item) => {
			const inc = incomingMap.get(item.id || item._id);
			if (!inc?.score || !item.score) return item;
			return {
				...item,
				score: pickFresherScore(item.score, inc.score) || item.score
			};
		});
	}
	return existingData;
}
function startQueryPersistence() {
	if (typeof window === "undefined" || persistenceStarted) return () => {};
	persistenceStarted = true;
	readAllValidPersistedRecords().then((records) => {
		for (const rec of records) {
			const existing = appQueryClient.getQueryData(rec.queryKey);
			if (existing === void 0) appQueryClient.setQueryData(rec.queryKey, rec.data, { updatedAt: rec.updatedAt });
			else {
				const merged = mergeHydratedMatchData(rec.queryKey, existing, rec.data);
				if (merged !== existing) appQueryClient.setQueryData(rec.queryKey, merged);
			}
		}
	});
	const unsubscribe = appQueryClient.getQueryCache().subscribe((event) => {
		if (event.type !== "updated") return;
		const query = event.query;
		if (query.state.status !== "success") return;
		if (query.state.data === void 0) return;
		if (!getPersistencePolicy(query.queryKey)) return;
		schedulePersist(query.queryKey, query.state.data, query.state.dataUpdatedAt || Date.now());
	});
	return () => {
		unsubscribe();
		persistenceStarted = false;
		if (persistFlushTimer !== null) {
			window.clearTimeout(persistFlushTimer);
			persistFlushTimer = null;
		}
	};
}
function clearPortalQueryCaches(portal, userId) {
	const scopePrefix = portal === "admin" ? "admin:" : "cust:";
	const exactScope = userId ? `${scopePrefix}${userId}` : null;
	appQueryClient.removeQueries({ predicate: (query) => {
		const key = query.queryKey;
		if (!Array.isArray(key) || key.length === 0) return false;
		const root = String(key[0]);
		if (portal === "admin" && root === "admin") return true;
		if (root === "notifications" && key[1] === portal) return true;
		if (portal === "customer" && (root === "chat" || root === "following" || root === "userPrivate" || root === "currentUser")) return true;
		return key.some((part) => {
			if (typeof part !== "string") return false;
			return exactScope ? part === exactScope : part.startsWith(scopePrefix);
		});
	} });
	clearPersistedScopeCaches(userId, portal);
}
// src/utils/deletedNotifications.ts
var STORAGE_KEY = "maidanlive_deleted_notif_ids_v1";
var TTL_MS = 3e5;
var memoryMap = /* @__PURE__ */ new Map();
var hydrated = false;
function pruneAndHydrate() {
	const now = Date.now();
	if (!hydrated && typeof window !== "undefined") {
		hydrated = true;
		try {
			const raw = window.sessionStorage.getItem(STORAGE_KEY);
			if (raw) {
				const parsed = JSON.parse(raw);
				if (parsed && typeof parsed === "object") {
					for (const [id, expiresAt] of Object.entries(parsed)) if (typeof expiresAt === "number" && expiresAt > now) memoryMap.set(id, expiresAt);
				}
			}
		} catch {}
	}
	for (const [id, expiresAt] of memoryMap.entries()) if (expiresAt <= now) memoryMap.delete(id);
}
function persist() {
	if (typeof window === "undefined") return;
	try {
		const obj = {};
		for (const [id, expiresAt] of memoryMap.entries()) obj[id] = expiresAt;
		window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(obj));
	} catch {}
}
function getNotificationId(n) {
	return String(n.id ?? n._id ?? "");
}
function markNotificationDeleted(id) {
	const cleanId = String(id || "").trim();
	if (!cleanId) return;
	pruneAndHydrate();
	memoryMap.set(cleanId, Date.now() + TTL_MS);
	persist();
}
function unmarkNotificationDeleted(id) {
	const cleanId = String(id || "").trim();
	if (!cleanId) return;
	pruneAndHydrate();
	if (memoryMap.delete(cleanId)) persist();
}
function isNotificationDeleted(id) {
	const cleanId = String(id || "").trim();
	if (!cleanId) return false;
	pruneAndHydrate();
	const expiresAt = memoryMap.get(cleanId);
	if (typeof expiresAt !== "number") return false;
	if (expiresAt <= Date.now()) {
		memoryMap.delete(cleanId);
		persist();
		return false;
	}
	return true;
}
function filterOutDeletedNotifications(list) {
	pruneAndHydrate();
	if (memoryMap.size === 0) return list;
	return list.filter((n) => !isNotificationDeleted(getNotificationId(n)));
}
// src/services/auth/authService.ts
var PENDING_VERIFICATION_TOKEN_KEY = "maidanlive_pending_verification_token";
var authService = {
	async getRegistrationConfig() {
		const { data } = await publicApi.get("/auth/registration-config");
		return data;
	},
	async checkUsernameAvailability(username) {
		const { data } = await (typeof window !== "undefined" && Boolean(localStorage.getItem("maidanlive_customer_token")) ? customerApi : publicApi).get("/auth/username-availability", { params: { username } });
		return data;
	},
	async registerCustomer(payload) {
		const { data } = await publicApi.post("/auth/register", payload);
		if (data.token && data.user) {
			if (data.refreshToken) this.saveCustomerRefreshToken(data.refreshToken);
			this.saveCustomerUserCache(data.user);
			this.clearPendingVerificationToken();
		} else if (data.requiresVerification && data.verificationToken) this.savePendingVerificationToken(data.verificationToken);
		return data;
	},
	async getPendingRegistrationStatus(verificationToken) {
		const { data } = await publicApi.post("/auth/register/pending-status", { verificationToken });
		return data;
	},
	async cancelPendingRegistration(verificationToken) {
		try {
			await publicApi.post("/auth/register/cancel", { verificationToken });
		} catch {} finally {
			this.clearPendingVerificationToken();
		}
	},
	async verifyEmailOtp(verificationToken, otp) {
		const { data } = await publicApi.post("/auth/register/verify-email", {
			verificationToken,
			otp
		});
		if (data.completed && data.token && data.user) {
			if (data.refreshToken) this.saveCustomerRefreshToken(data.refreshToken);
			this.saveCustomerUserCache(data.user);
			this.clearPendingVerificationToken();
		}
		return data;
	},
	async verifyMobileOtp(verificationToken, otp) {
		const { data } = await publicApi.post("/auth/register/verify-mobile", {
			verificationToken,
			otp
		});
		if (data.completed && data.token && data.user) {
			if (data.refreshToken) this.saveCustomerRefreshToken(data.refreshToken);
			this.saveCustomerUserCache(data.user);
			this.clearPendingVerificationToken();
		}
		return data;
	},
	async resendEmailOtp(verificationToken) {
		const { data } = await publicApi.post("/auth/register/resend-email", { verificationToken });
		return data;
	},
	async resendMobileOtp(verificationToken) {
		const { data } = await publicApi.post("/auth/register/resend-mobile", { verificationToken });
		return data;
	},
	savePendingVerificationToken(token) {
		if (typeof window === "undefined") return;
		try {
			window.localStorage.setItem(PENDING_VERIFICATION_TOKEN_KEY, token);
		} catch {}
	},
	getPendingVerificationToken() {
		if (typeof window === "undefined") return null;
		try {
			return window.localStorage.getItem(PENDING_VERIFICATION_TOKEN_KEY);
		} catch {
			return null;
		}
	},
	clearPendingVerificationToken() {
		if (typeof window === "undefined") return;
		try {
			window.localStorage.removeItem(PENDING_VERIFICATION_TOKEN_KEY);
		} catch {}
	},
	async loginCustomer(payload) {
		const { data } = await publicApi.post("/auth/login", payload);
		if (data.refreshToken) this.saveCustomerRefreshToken(data.refreshToken);
		if (data.user) this.saveCustomerUserCache(data.user);
		return data;
	},
	async loginWithSocialFirebase(payload) {
		const { data } = await publicApi.post("/auth/social/firebase", payload);
		if (data.refreshToken) this.saveCustomerRefreshToken(data.refreshToken);
		if (data.user) this.saveCustomerUserCache(data.user);
		return data;
	},
	async fetchCustomerProfile() {
		const { data } = await customerApi.get("/auth/me");
		this.saveCustomerUserCache(data.user);
		return data.user;
	},
	async updateCustomerProfile(payload) {
		const { data } = await customerApi.patch("/auth/me", payload);
		this.saveCustomerUserCache(data.user);
		return data.user;
	},
	async changeCustomerPassword(payload) {
		const { data } = await customerApi.patch("/auth/change-password", payload);
		return data;
	},
	async getAdminSetupStatus() {
		const { data } = await publicApi.get("/auth/admin/setup-status");
		return data;
	},
	async bootstrapSuperAdmin(payload) {
		const { data } = await publicApi.post("/auth/admin/bootstrap", payload);
		if (data.refreshToken) this.saveAdminRefreshToken(data.refreshToken);
		if (data.user) this.saveAdminUserCache(data.user);
		return data;
	},
	async loginAdmin(payload) {
		const { data } = await publicApi.post("/auth/admin/login", payload);
		if (data.refreshToken) this.saveAdminRefreshToken(data.refreshToken);
		if (data.user) this.saveAdminUserCache(data.user);
		return data;
	},
	async fetchAdminProfile() {
		const { data } = await adminApi.get("/auth/me");
		if (data.portal !== "admin") throw new Error("Invalid portal session.");
		this.saveAdminUserCache(data.user);
		return data.user;
	},
	async changeAdminPassword(payload) {
		const { data } = await adminApi.patch("/auth/change-password", payload);
		return data;
	},
	async refreshAccessToken(portal) {
		const result = await performSingleFlightRefresh(portal === "admin" ? ADMIN_TOKEN_KEY : CUSTOMER_TOKEN_KEY, portal === "admin" ? ADMIN_REFRESH_KEY : CUSTOMER_REFRESH_KEY, portal, { force: true });
		if (!result?.token) return null;
		return {
			token: result.token,
			refreshToken: result.refreshToken,
			user: result.user
		};
	},
	async ensureFreshCustomerToken() {
		return ensureFreshPortalToken("customer");
	},
	async ensureFreshAdminToken() {
		return ensureFreshPortalToken("admin");
	},
	async logoutSession(portal) {
		const client = portal === "admin" ? adminApi : customerApi;
		const refreshToken = portal === "admin" ? this.getAdminRefreshToken() : this.getCustomerRefreshToken();
		try {
			await client.post("/auth/logout", { refreshToken });
		} catch {}
	},
	async logoutAllSessions(portal) {
		await (portal === "admin" ? adminApi : customerApi).post("/auth/logout-all");
	},
	async listSessions(portal = "admin") {
		const { data } = await (portal === "admin" ? adminApi : customerApi).get("/auth/sessions");
		return data.sessions;
	},
	async revokeSession(sessionId, portal = "admin") {
		await (portal === "admin" ? adminApi : customerApi).delete(`/auth/sessions/${sessionId}`);
	},
	async forgotPassword(email) {
		const { data } = await publicApi.post("/auth/forgot-password", { email });
		return data;
	},
	async resetPassword(payload) {
		const { data } = await publicApi.post("/auth/reset-password", payload);
		return data;
	},
	async setup2FA(portal = "admin") {
		const { data } = await (portal === "admin" ? adminApi : customerApi).post("/auth/2fa/setup");
		return data;
	},
	async verify2FA(code, portal = "admin") {
		const { data } = await (portal === "admin" ? adminApi : customerApi).post("/auth/2fa/verify-enable", { code });
		return data;
	},
	async disable2FA(password, portal = "admin") {
		const { data } = await (portal === "admin" ? adminApi : customerApi).post("/auth/2fa/disable", { password });
		return data;
	},
	async getSecurityPolicy() {
		const { data } = await adminApi.get("/auth/admin/security-policy");
		return data;
	},
	async updateSecurityPolicy(payload) {
		const { data } = await adminApi.patch("/auth/admin/security-policy", payload);
		return data.policy;
	},
	async listRoleAssignments(userId) {
		const { data } = await adminApi.get("/auth/admin/role-assignments", { params: userId ? { userId } : void 0 });
		return data.assignments;
	},
	async createRoleAssignment(payload) {
		const { data } = await adminApi.post("/auth/admin/role-assignments", payload);
		return data.assignment;
	},
	async deleteRoleAssignment(id) {
		await adminApi.delete(`/auth/admin/role-assignments/${id}`);
	},
	saveCustomerToken(token) {
		window.localStorage.setItem(CUSTOMER_TOKEN_KEY, token);
	},
	clearCustomerToken() {
		window.localStorage.removeItem(CUSTOMER_TOKEN_KEY);
		window.localStorage.removeItem(CUSTOMER_REFRESH_KEY);
		window.localStorage.removeItem(CUSTOMER_USER_CACHE_KEY);
	},
	getCustomerToken() {
		return window.localStorage.getItem(CUSTOMER_TOKEN_KEY);
	},
	saveCustomerRefreshToken(token) {
		window.localStorage.setItem(CUSTOMER_REFRESH_KEY, token);
	},
	getCustomerRefreshToken() {
		return window.localStorage.getItem(CUSTOMER_REFRESH_KEY);
	},
	saveCustomerUserCache(user) {
		try {
			window.localStorage.setItem(CUSTOMER_USER_CACHE_KEY, JSON.stringify(user));
		} catch {}
	},
	getCustomerUserCache() {
		try {
			if (!(Boolean(window.localStorage.getItem("maidanlive_customer_token")) || Boolean(window.localStorage.getItem("maidanlive_customer_refresh_token")))) return null;
			const raw = window.localStorage.getItem(CUSTOMER_USER_CACHE_KEY);
			return raw ? JSON.parse(raw) : null;
		} catch {
			return null;
		}
	},
	saveAdminToken(token) {
		window.localStorage.setItem(ADMIN_TOKEN_KEY, token);
	},
	clearAdminToken() {
		window.localStorage.removeItem(ADMIN_TOKEN_KEY);
		window.localStorage.removeItem(ADMIN_REFRESH_KEY);
		window.localStorage.removeItem(ADMIN_USER_CACHE_KEY);
	},
	getAdminToken() {
		return window.localStorage.getItem(ADMIN_TOKEN_KEY);
	},
	saveAdminRefreshToken(token) {
		window.localStorage.setItem(ADMIN_REFRESH_KEY, token);
	},
	getAdminRefreshToken() {
		return window.localStorage.getItem(ADMIN_REFRESH_KEY);
	},
	saveAdminUserCache(user) {
		try {
			window.localStorage.setItem(ADMIN_USER_CACHE_KEY, JSON.stringify(user));
		} catch {}
	},
	getAdminUserCache() {
		try {
			if (!(Boolean(window.localStorage.getItem("maidanlive_admin_token")) || Boolean(window.localStorage.getItem("maidanlive_admin_refresh_token")))) return null;
			const raw = window.localStorage.getItem(ADMIN_USER_CACHE_KEY);
			return raw ? JSON.parse(raw) : null;
		} catch {
			return null;
		}
	}
};
// src/hooks/useScrollRestoration.ts
var SCROLL_MAP_KEY = "maidanlive_scroll_positions_v1";
var memoryScrollMap = /* @__PURE__ */ new Map();
function readStoredMap() {
	if (typeof window === "undefined") return {};
	try {
		const raw = window.sessionStorage.getItem(SCROLL_MAP_KEY);
		if (!raw) return {};
		const parsed = JSON.parse(raw);
		return parsed && typeof parsed === "object" ? parsed : {};
	} catch {
		return {};
	}
}
function writeStoredMap(map) {
	if (typeof window === "undefined") return;
	try {
		const entries = Object.entries(map).slice(-80);
		window.sessionStorage.setItem(SCROLL_MAP_KEY, JSON.stringify(Object.fromEntries(entries)));
	} catch {}
}
function clearScrollRestorationCache(prefix) {
	if (!prefix) {
		memoryScrollMap.clear();
		if (typeof window !== "undefined") try {
			window.sessionStorage.removeItem(SCROLL_MAP_KEY);
		} catch {}
		return;
	}
	for (const key of Array.from(memoryScrollMap.keys())) if (key.startsWith(prefix)) memoryScrollMap.delete(key);
	const stored = readStoredMap();
	let changed = false;
	for (const key of Object.keys(stored)) if (key.startsWith(prefix)) {
		delete stored[key];
		changed = true;
	}
	if (changed) writeStoredMap(stored);
}
function useScrollRestoration(storageKey, options) {
	const location = useLocation();
	const key = storageKey || `${location.pathname}${location.search}`;
	const ready = options?.ready !== false;
	const resetForKeyRef = (0, import_react.useRef)(null);
	(0, import_react.useEffect)(() => {
		if (typeof window === "undefined") return;
		if ("scrollRestoration" in window.history) window.history.scrollRestoration = "manual";
		clearScrollRestorationCache();
	}, []);
	(0, import_react.useEffect)(() => {
		if (typeof window === "undefined" || !ready) return;
		if (resetForKeyRef.current === key) return;
		resetForKeyRef.current = key;
		window.scrollTo({
			top: 0,
			left: 0,
			behavior: "auto"
		});
		if (document.documentElement) document.documentElement.scrollTop = 0;
		if (document.body) document.body.scrollTop = 0;
	}, [key, ready]);
}
// src/utils/notificationNav.ts
function resolveNotificationTarget(n, portal = "customer") {
	const link = (n.link || "").trim();
	const meta = n.metadata || {};
	if (portal === "admin") {
		if (link.startsWith("/admin/")) return link;
		if (n.type === "TOURNAMENT_APPLICATION_SUBMITTED" || meta.view === "applications") {
			const tid = meta.tournamentId || n.entityId || "";
			return `/admin/tournaments?tab=applications${tid ? `&highlight=${tid}` : ""}`;
		}
		if (n.type === "PAYMENT_SUBMITTED") return meta.registrationId ? `/admin/payments?registrationId=${meta.registrationId}` : "/admin/payments";
		if (n.type === "TEAM_EDITED" || n.type === "REGISTRATION_SUBMITTED") return meta.registrationId ? `/admin/registrations?highlight=${meta.registrationId}` : "/admin/registrations";
		if (n.entityType === "TournamentRegistration") return `/admin/registrations?highlight=${n.entityId || meta.registrationId || ""}`;
		if (n.entityType === "Tournament" && n.entityId) return `/admin/tournaments`;
		if (n.entityType === "Fixture") return `/admin/fixtures`;
		if (link.startsWith("/")) return link;
		return "/admin/dashboard";
	}
	if (n.type === "TOURNAMENT_APPLICATION_REJECTED" || n.type === "TOURNAMENT_APPLICATION_UNDER_REVIEW" || n.type === "TOURNAMENT_FEE_REFUNDED") {
		const appId = meta.applicationId || meta.tournamentId || n.entityId || "";
		return `/tournaments?tab=my-applications${appId ? `&highlight=${appId}` : ""}`;
	}
	if (n.type === "TOURNAMENT_APPLICATION_APPROVED") {
		const tid = meta.tournamentId || n.entityId || "";
		return tid ? `/tournaments/${tid}` : "/tournaments";
	}
	if (n.type === "ACADEMY_CONNECTION_REQUEST") {
		if (link.startsWith("/")) return link;
		if (meta.direction === "ACADEMY_TO_PLAYER") return "/my-player-id?tab=academies";
		return meta.academyId ? `/my-academy?tab=connections&academyId=${meta.academyId}` : "/my-academy?tab=connections";
	}
	if (n.type === "ACADEMY_CONNECTION_APPROVED" || n.type === "ACADEMY_CONNECTION_REJECTED" || n.type === "ACADEMY_MEMBER_REMOVED" || n.type === "ACADEMY_MEMBER_LEFT") {
		if (link.startsWith("/")) return link;
		if (n.type === "ACADEMY_MEMBER_LEFT") return meta.academyId ? `/my-academy?tab=connections&academyId=${meta.academyId}` : "/my-academy?tab=connections";
		return "/my-player-id?tab=academies";
	}
	if (link.startsWith("/")) {
		if (n.type === "FIXTURE_UPDATED" && !link.includes("tab=") && link.startsWith("/tournaments/")) return `${link}?tab=bracket`;
		if ((n.type === "PAYMENT_APPROVED" || n.type === "PAYMENT_REJECTED" || n.type === "REGISTRATION_REVIEWED") && !link.includes("tab=") && link.startsWith("/tournaments/")) return `${link}?tab=register`;
		return link;
	}
	if (meta.tournamentId) {
		if (meta.tab) return `/tournaments/${meta.tournamentId}?tab=${meta.tab}`;
		return `/tournaments/${meta.tournamentId}`;
	}
	switch (n.entityType) {
		case "LiveStream":
		case "Match": return n.entityId ? `/live/${n.entityId}` : "/";
		case "Tournament": return n.entityId ? `/tournaments/${n.entityId}` : "/tournaments";
		case "Fixture": return meta.tournamentId ? `/tournaments/${meta.tournamentId}?tab=bracket` : "/tournaments";
		case "Team": return n.entityId ? `/teams/${n.entityId}` : "/teams";
		case "Player": return n.entityId ? `/players/${n.entityId}` : "/leaderboards";
		case "PlayerProfile": return n.type === "PLAYER_PROFILE_APPROVED" ? "/my-player-id" : "/players/register";
		case "Academy": return n.entityId ? `/academies/${n.entityId}` : "/academies";
		case "AcademyEnquiryThread": return "/my-academy?tab=enquiries";
		case "TournamentRegistration": return meta.tournamentId ? `/tournaments/${meta.tournamentId}?tab=register` : "/tournaments";
		case "SocialPost": return n.entityId ? `/updates/${n.entityId}` : "/updates";
		case "DirectConversation": return n.entityId ? `/messages/${n.entityId}` : "/messages";
		case "TeamInvitation": return meta.inviteToken ? `/teams/invite/${meta.inviteToken}` : "/teams?tab=my-teams";
		case "User": return n.entityId ? `/users/${n.entityId}` : "/updates";
		case "ContentReport": return "/notifications";
		default: return "/tournaments";
	}
}
// src/services/push/pushService.ts
var NATIVE_FCM_TOKEN_STORAGE_KEY = "maidanlive_native_fcm_token";
var channelsEnsured = false;
var nativeTokenCache = typeof window !== "undefined" ? window.localStorage.getItem(NATIVE_FCM_TOKEN_STORAGE_KEY) : null;
var listenersInitialized = false;
var activeNavHandler = null;
var activeHandles = [];
var nativePushConfiguredPromise = null;
/**
* Checks whether the native Android APK has Firebase configured (`google_app_id`
* from `android/app/google-services.json`). Calling `@capacitor/push-notifications`
* `register()` without it throws `IllegalStateException: Default FirebaseApp is
* not initialized` inside Capacitor's background Bridge thread and terminates the app.
*/
async function isNativePushConfigured() {
	if (!Capacitor.isNativePlatform()) return false;
	if (!Capacitor.isPluginAvailable("PushNotifications")) return false;
	if (Capacitor.getPlatform() !== "android") return true;
	if (!nativePushConfiguredPromise) nativePushConfiguredPromise = (async () => {
		try {
			const res = await MaidanNative.isPushConfigured();
			return Boolean(res?.configured);
		} catch {
			try {
				const snap = await MaidanNative.getAllPermissionStatuses();
				return Boolean(snap?.pushConfigured);
			} catch {
				return false;
			}
		}
	})();
	return nativePushConfiguredPromise;
}
function getPushApi(portal) {
	if (portal === "admin") return adminApi;
	if (portal === "customer") return customerApi;
	if (typeof window !== "undefined") {
		const path = window.location.pathname || "";
		const hasAdmin = Boolean(window.localStorage.getItem(ADMIN_TOKEN_KEY));
		const hasCustomer = Boolean(window.localStorage.getItem(CUSTOMER_TOKEN_KEY));
		if ((path.startsWith("/admin") || path.startsWith("/broadcast")) && hasAdmin) return adminApi;
		if (hasCustomer) return customerApi;
		if (hasAdmin) return adminApi;
	}
	return customerApi;
}
function resolveActiveAuthToken(portal) {
	if (typeof window === "undefined") return "";
	if (portal === "admin") return window.localStorage.getItem("maidanlive_admin_token") || "";
	if (portal === "customer") return window.localStorage.getItem("maidanlive_customer_token") || "";
	const path = window.location.pathname || "";
	if (path.startsWith("/admin") || path.startsWith("/broadcast")) return window.localStorage.getItem("maidanlive_admin_token") || window.localStorage.getItem("maidanlive_customer_token") || "";
	return window.localStorage.getItem("maidanlive_customer_token") || window.localStorage.getItem("maidanlive_admin_token") || "";
}
async function syncNativeBackgroundFeedConfig(portal, userId) {
	if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") return false;
	const authToken = resolveActiveAuthToken(portal);
	const apiOrigin = getBackendOrigin();
	if (!authToken || !apiOrigin) return false;
	try {
		const res = await MaidanNative.configureBackgroundNotifications({
			apiOrigin,
			authToken,
			userId
		});
		return Boolean(res?.configured);
	} catch {
		return false;
	}
}
async function clearNativeBackgroundNotifications() {
	if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") return;
	try {
		await MaidanNative.clearBackgroundNotifications();
	} catch {}
}
async function showNativeInstagramNotification(payload) {
	if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") return;
	try {
		await MaidanNative.showLocalNotification(payload);
	} catch {}
}
function saveNativeFcmToken(token) {
	nativeTokenCache = token;
	if (typeof window !== "undefined") try {
		window.localStorage.setItem(NATIVE_FCM_TOKEN_STORAGE_KEY, token);
	} catch {}
}
async function ensureAndroidNotificationChannels() {
	if (!Capacitor.isNativePlatform() || Capacitor.getPlatform() !== "android") return;
	if (!Capacitor.isPluginAvailable("PushNotifications")) return;
	if (channelsEnsured) return;
	channelsEnsured = true;
	const channels = [
		{
			id: "live_match_alerts",
			name: "Live Match Alerts",
			description: "Live score updates, wickets, and match start alerts",
			importance: 4,
			vibration: true
		},
		{
			id: "upcoming_match_reminders",
			name: "Upcoming Match Reminders",
			description: "Reminders before scheduled matches and tournaments start",
			importance: 4,
			vibration: true
		},
		{
			id: "tournament_updates",
			name: "Tournament & Approval Updates",
			description: "Fixture updates, team approvals, and verification notices",
			importance: 3,
			vibration: true
		},
		{
			id: "chat_messages",
			name: "Chat & Messages",
			description: "Direct messages, group chats, and academy enquiries",
			importance: 4,
			vibration: true
		},
		{
			id: "general_notifications",
			name: "General Notifications",
			description: "Announcements and account updates from MaidanLive",
			importance: 3,
			vibration: true
		}
	];
	try {
		await Promise.all(channels.map((ch) => PushNotifications.createChannel(ch).catch(() => {})));
	} catch {}
}
async function sendNativeTokenToBackend(token, portal, syncOnly = false) {
	if (!token) return;
	const targets = portal ? [portal] : [];
	if (!portal && typeof window !== "undefined") {
		if (window.localStorage.getItem("maidanlive_customer_token")) targets.push("customer");
		if (window.localStorage.getItem("maidanlive_admin_token")) targets.push("admin");
	}
	for (const targetPortal of targets) await (targetPortal === "admin" ? adminApi : customerApi).post("/v1/notifications/device-token", {
		platform: "android",
		fcmToken: token,
		userAgent: typeof navigator !== "undefined" ? navigator.userAgent : "Android",
		syncOnly
	}).catch(() => {});
}
function initializeNativePushListeners(onNavigate) {
	if (onNavigate) activeNavHandler = onNavigate;
	if (!Capacitor.isNativePlatform() || typeof window === "undefined") return () => {
		if (activeNavHandler === onNavigate) activeNavHandler = null;
	};
	if (listenersInitialized) return () => {
		if (activeNavHandler === onNavigate) activeNavHandler = null;
	};
	listenersInitialized = true;
	let disposed = false;
	ensureAndroidNotificationChannels();
	(async () => {
		if (!await isNativePushConfigured() || disposed) return;
		const handles = await Promise.all([
			PushNotifications.addListener("registration", (token) => {
				const value = String(token?.value || "").trim();
				if (!value) return;
				saveNativeFcmToken(value);
				sendNativeTokenToBackend(value, void 0, true);
			}),
			PushNotifications.addListener("registrationError", (err) => {}),
			PushNotifications.addListener("pushNotificationReceived", (notification) => {
				const data = notification?.data || {};
				window.dispatchEvent(new CustomEvent("maidanlive:notification", { detail: {
					portal: String(data.url || "").startsWith("/admin") ? "admin" : "customer",
					notification: {
						id: notification.id || `fcm-${Date.now()}`,
						title: notification.title || data.title || "MaidanLive",
						message: notification.body || data.body || "",
						link: data.url || "/notifications",
						type: data.type || "MATCH_LIVE",
						entityType: data.entityType || "Notification",
						entityId: data.entityId || "",
						createdAt: (/* @__PURE__ */ new Date()).toISOString(),
						isRead: false
					}
				} }));
			}),
			PushNotifications.addListener("pushNotificationActionPerformed", (action) => {
				const data = action?.notification?.data || {};
				const rawUrl = String(data.url || "").trim();
				const portal = rawUrl.startsWith("/admin") ? "admin" : "customer";
				const target = rawUrl.startsWith("/") && !rawUrl.startsWith("//") ? rawUrl : resolveNotificationTarget({
					id: action.notification?.id || "",
					type: data.type || "MATCH_LIVE",
					title: action.notification?.title || "",
					message: action.notification?.body || "",
					entityType: data.entityType || "Notification",
					entityId: data.entityId || "",
					link: rawUrl,
					metadata: data,
					isRead: false,
					createdAt: (/* @__PURE__ */ new Date()).toISOString()
				}, portal);
				if (activeNavHandler) activeNavHandler(target || "/notifications");
				else window.location.assign(target || "/notifications");
			})
		]);
		if (disposed) {
			handles.forEach((h) => h.remove().catch(() => {}));
			return;
		}
		activeHandles = handles;
	})().catch(() => {});
	return () => {
		disposed = true;
		if (activeNavHandler === onNavigate) activeNavHandler = null;
		listenersInitialized = false;
		activeHandles.forEach((h) => h.remove().catch(() => {}));
		activeHandles = [];
	};
}
async function syncNativePushRegistration(portal, options) {
	if (!Capacitor.isNativePlatform()) return false;
	try {
		await ensureAndroidNotificationChannels();
		let granted = (await MaidanNative.getAllPermissionStatuses().catch(() => null))?.notifications === "granted";
		if (!granted && options?.requestIfNeeded) granted = (await requestPermission("notifications")).status === "granted";
		if (granted) await syncNativeBackgroundFeedConfig(portal, options?.userId);
		if (!await isNativePushConfigured()) return granted;
		let perm = await PushNotifications.checkPermissions();
		if (perm.receive !== "granted" && options?.requestIfNeeded) perm = await PushNotifications.requestPermissions();
		if (perm.receive !== "granted") return granted;
		if (nativeTokenCache) await sendNativeTokenToBackend(nativeTokenCache, portal, Boolean(options?.syncOnly));
		await PushNotifications.register();
		return true;
	} catch {
		return false;
	}
}
async function unsubscribeNativePushToken(portal) {
	if (!Capacitor.isNativePlatform()) return;
	try {
		await clearNativeBackgroundNotifications();
		await getPushApi(portal).delete("/v1/notifications/device-token", { data: nativeTokenCache ? {
			fcmToken: nativeTokenCache,
			platform: "android",
			keepPreference: true
		} : {
			platform: "android",
			keepPreference: true
		} });
	} catch {}
}
function urlBase64ToUint8Array(base64String) {
	const base64 = (base64String + "=".repeat((4 - base64String.length % 4) % 4)).replace(/-/g, "+").replace(/_/g, "/");
	const rawData = window.atob(base64);
	const outputArray = new Uint8Array(rawData.length);
	for (let i = 0; i < rawData.length; i += 1) outputArray[i] = rawData.charCodeAt(i);
	return outputArray;
}
function isWebPushSupported() {
	if (typeof window === "undefined") return false;
	if (Capacitor.isNativePlatform()) return true;
	return "Notification" in window && "serviceWorker" in navigator && "PushManager" in window;
}
async function getCurrentPushSubscription() {
	if (typeof window === "undefined" || !("serviceWorker" in navigator) || !("PushManager" in window)) return null;
	try {
		return await (await navigator.serviceWorker.ready).pushManager.getSubscription();
	} catch {
		return null;
	}
}
async function subscribeToWebPush(portal) {
	if (Capacitor.isNativePlatform()) try {
		await ensureAndroidNotificationChannels();
		const { status } = await requestPermission("notifications");
		let receiveStatus = status;
		if (receiveStatus !== "granted" && Capacitor.isPluginAvailable("PushNotifications")) receiveStatus = (await PushNotifications.requestPermissions()).receive === "granted" ? "granted" : "denied";
		if (receiveStatus !== "granted") return {
			ok: false,
			platform: "android",
			reason: "Notification permission denied. Enable Notifications in App Settings."
		};
		const bgConfigured = await syncNativeBackgroundFeedConfig(portal);
		if (!await isNativePushConfigured()) return bgConfigured ? {
			ok: true,
			platform: "android"
		} : {
			ok: false,
			platform: "android",
			reason: "Sign in required to sync background notifications."
		};
		const api = getPushApi(portal);
		if (nativeTokenCache) {
			await api.post("/v1/notifications/device-token", {
				platform: "android",
				fcmToken: nativeTokenCache,
				userAgent: navigator.userAgent
			});
			await PushNotifications.register().catch(() => {});
			return {
				ok: true,
				platform: "android"
			};
		}
		await new Promise((resolve, reject) => {
			let settled = false;
			let regHandle = null;
			let errHandle = null;
			const cleanup = () => {
				settled = true;
				regHandle?.remove().catch(() => {});
				errHandle?.remove().catch(() => {});
			};
			const timeout = window.setTimeout(() => {
				cleanup();
				reject(/* @__PURE__ */ new Error("FCM registration timed out"));
			}, 8e3);
			Promise.all([PushNotifications.addListener("registration", async (token) => {
				window.clearTimeout(timeout);
				cleanup();
				try {
					const value = String(token?.value || "").trim();
					if (value) {
						saveNativeFcmToken(value);
						await api.post("/v1/notifications/device-token", {
							platform: "android",
							fcmToken: value,
							userAgent: navigator.userAgent
						});
					}
					resolve();
				} catch (err) {
					reject(err);
				}
			}), PushNotifications.addListener("registrationError", (err) => {
				window.clearTimeout(timeout);
				cleanup();
				reject(new Error(err?.error || "FCM registration failed"));
			})]).then(([rH, eH]) => {
				if (settled) {
					rH.remove().catch(() => {});
					eH.remove().catch(() => {});
					return;
				}
				regHandle = rH;
				errHandle = eH;
				return PushNotifications.register();
			}).catch((err) => {
				window.clearTimeout(timeout);
				cleanup();
				reject(err);
			});
		}).catch(() => {});
		return {
			ok: true,
			platform: "android"
		};
	} catch (err) {
		return {
			ok: false,
			platform: "android",
			reason: err?.message || "Unable to enable notifications on this device."
		};
	}
	if (!isWebPushSupported()) return {
		ok: false,
		platform: "web",
		reason: "Push notifications are not supported in this browser."
	};
	let permission = Notification.permission;
	if (permission === "default") permission = await Notification.requestPermission();
	if (permission !== "granted") return {
		ok: false,
		platform: "web",
		reason: "Browser notification permission was not granted."
	};
	const api = getPushApi(portal);
	const registration = await navigator.serviceWorker.ready;
	let subscription = await registration.pushManager.getSubscription();
	if (!subscription) {
		const { data } = await api.get("/push/vapid-public-key");
		if (!data?.publicKey) throw new Error("Server push key unavailable.");
		const appServerKey = urlBase64ToUint8Array(data.publicKey);
		subscription = await registration.pushManager.subscribe({
			userVisibleOnly: true,
			applicationServerKey: appServerKey.buffer
		});
	}
	const subJson = subscription.toJSON();
	await api.post("/push/subscribe", {
		platform: "web",
		endpoint: subJson.endpoint,
		keys: subJson.keys,
		userAgent: navigator.userAgent
	});
	return {
		ok: true,
		platform: "web"
	};
}
async function unsubscribeFromWebPush(portal) {
	const api = getPushApi(portal);
	if (Capacitor.isNativePlatform()) {
		await clearNativeBackgroundNotifications();
		await api.delete("/push/unsubscribe", { data: nativeTokenCache ? {
			platform: "android",
			fcmToken: nativeTokenCache
		} : { platform: "android" } });
		return;
	}
	const existing = await getCurrentPushSubscription();
	const endpoint = existing?.endpoint;
	if (existing) try {
		await existing.unsubscribe();
	} catch {}
	await api.delete("/push/unsubscribe", { data: endpoint ? { endpoint } : {} });
}
// src/context/AuthContext.tsx
var import_jsx_runtime = require_jsx_runtime();
var AuthContext = (0, import_react.createContext)(null);
function AuthProvider({ children }) {
	const [customerUser, setCustomerUser] = (0, import_react.useState)(() => typeof window !== "undefined" ? authService.getCustomerUserCache() : null);
	const [customerLoading, setCustomerLoading] = (0, import_react.useState)(true);
	const [adminUser, setAdminUser] = (0, import_react.useState)(() => typeof window !== "undefined" ? authService.getAdminUserCache() : null);
	const [adminLoading, setAdminLoading] = (0, import_react.useState)(true);
	const [authNotice, setAuthNotice] = (0, import_react.useState)(null);
	const [unreadNotifications, setUnreadNotifications] = (0, import_react.useState)(0);
	const [adminUnreadNotifications, setAdminUnreadNotifications] = (0, import_react.useState)(0);
	const [hasUnseenUpdates, setHasUnseenUpdates] = (0, import_react.useState)(false);
	const customerUserRef = (0, import_react.useRef)(customerUser);
	customerUserRef.current = customerUser;
	const adminUserRef = (0, import_react.useRef)(adminUser);
	adminUserRef.current = adminUser;
	const followingIdsRef = (0, import_react.useRef)(/* @__PURE__ */ new Set());
	const customerRefreshInFlightRef = (0, import_react.useRef)(null);
	const adminRefreshInFlightRef = (0, import_react.useRef)(null);
	const notifRefreshInFlightRef = (0, import_react.useRef)(null);
	const adminNotifRefreshInFlightRef = (0, import_react.useRef)(null);
	const clearAuthNotice = (0, import_react.useCallback)(() => setAuthNotice(null), []);
	const clearUnseenUpdates = (0, import_react.useCallback)(() => setHasUnseenUpdates(false), []);
	const adjustUnreadNotifications = (0, import_react.useCallback)((delta) => {
		setUnreadNotifications((prev) => Math.max(0, prev + delta));
	}, []);
	const setUnreadNotificationsCount = (0, import_react.useCallback)((count) => {
		setUnreadNotifications(Math.max(0, Math.floor(count)));
	}, []);
	const refreshNotifications = (0, import_react.useCallback)(async () => {
		if (notifRefreshInFlightRef.current) return notifRefreshInFlightRef.current;
		const promise = (async () => {
			if (!(Boolean(authService.getCustomerToken()) || Boolean(authService.getCustomerRefreshToken()))) {
				setUnreadNotifications(0);
				return;
			}
			try {
				const res = await platformOpsService.listNotifications("customer");
				const filteredList = filterOutDeletedNotifications(res.notifications || []);
				const safeRes = (res.notifications?.length || 0) - filteredList.length > 0 ? {
					...res,
					notifications: filteredList,
					unreadCount: filteredList.filter((n) => !n.isRead && n.type !== "DIRECT_MESSAGE").length
				} : res;
				const activeUserId = customerUserRef.current?.id;
				if (activeUserId) appQueryClient.setQueryData(queryKeys.notifications("customer", getAuthScopeKey("customer", activeUserId)), safeRes);
				setUnreadNotifications(safeRes.unreadCount || 0);
			} catch {}
		})().finally(() => {
			notifRefreshInFlightRef.current = null;
		});
		notifRefreshInFlightRef.current = promise;
		return promise;
	}, []);
	const refreshAdminNotifications = (0, import_react.useCallback)(async () => {
		if (adminNotifRefreshInFlightRef.current) return adminNotifRefreshInFlightRef.current;
		const promise = (async () => {
			if (!(Boolean(authService.getAdminToken()) || Boolean(authService.getAdminRefreshToken()))) {
				setAdminUnreadNotifications(0);
				return;
			}
			try {
				const res = await platformOpsService.listNotifications("admin");
				const activeAdminId = adminUserRef.current?.id;
				if (activeAdminId) appQueryClient.setQueryData(queryKeys.notifications("admin", getAuthScopeKey("admin", activeAdminId)), res);
				setAdminUnreadNotifications(res.unreadCount || 0);
			} catch {}
		})().finally(() => {
			adminNotifRefreshInFlightRef.current = null;
		});
		adminNotifRefreshInFlightRef.current = promise;
		return promise;
	}, []);
	const refreshCustomer = (0, import_react.useCallback)(async () => {
		if (customerRefreshInFlightRef.current) return customerRefreshInFlightRef.current;
		const promise = (async () => {
			const token = await authService.ensureFreshCustomerToken();
			const refreshToken = authService.getCustomerRefreshToken();
			if (!token && !refreshToken) {
				clearPortalQueryCaches("customer", customerUserRef.current?.id);
				setCustomerUser(null);
				setUnreadNotifications(0);
				setCustomerLoading(false);
				return;
			}
			try {
				const user = await authService.fetchCustomerProfile();
				setCustomerUser(user);
				refreshNotifications();
			} catch (err) {
				const stillHasRefresh = Boolean(authService.getCustomerRefreshToken());
				const status = axios.isAxiosError(err) ? err.response?.status : void 0;
				if (!stillHasRefresh || status === 401 || status === 403) {
					if (!stillHasRefresh) {
						clearPortalQueryCaches("customer", customerUserRef.current?.id);
						authService.clearCustomerToken();
						setCustomerUser(null);
						setUnreadNotifications(0);
					}
				}
			} finally {
				setCustomerLoading(false);
			}
		})().finally(() => {
			customerRefreshInFlightRef.current = null;
		});
		customerRefreshInFlightRef.current = promise;
		return promise;
	}, [refreshNotifications]);
	const refreshAdmin = (0, import_react.useCallback)(async () => {
		if (adminRefreshInFlightRef.current) return adminRefreshInFlightRef.current;
		const promise = (async () => {
			const token = await authService.ensureFreshAdminToken();
			const refreshToken = authService.getAdminRefreshToken();
			if (!token && !refreshToken) {
				clearPortalQueryCaches("admin", adminUserRef.current?.id);
				setAdminUser(null);
				setAdminUnreadNotifications(0);
				setAdminLoading(false);
				return;
			}
			try {
				const user = await authService.fetchAdminProfile();
				setAdminUser(user);
				refreshAdminNotifications();
			} catch (err) {
				const stillHasRefresh = Boolean(authService.getAdminRefreshToken());
				const status = axios.isAxiosError(err) ? err.response?.status : void 0;
				if (err instanceof Error && err.message === "Invalid portal session." || !stillHasRefresh || status === 401 && !stillHasRefresh || status === 403) {
					clearPortalQueryCaches("admin", adminUserRef.current?.id);
					authService.clearAdminToken();
					setAdminUser(null);
					setAdminUnreadNotifications(0);
				}
			} finally {
				setAdminLoading(false);
			}
		})().finally(() => {
			adminRefreshInFlightRef.current = null;
		});
		adminRefreshInFlightRef.current = promise;
		return promise;
	}, [refreshAdminNotifications]);
	(0, import_react.useEffect)(() => {
		refreshCustomer();
		refreshAdmin();
		if (customerUserRef.current?.id) refreshNotifications();
		if (adminUserRef.current?.id) refreshAdminNotifications();
		const onAuthExpired = (ev) => {
			const portal = ev?.detail?.portal;
			if (portal === "admin") {
				clearPortalQueryCaches("admin", adminUserRef.current?.id);
				clearScrollRestorationCache("/admin");
				authService.clearAdminToken();
				setAdminUser(null);
				setAdminUnreadNotifications(0);
			} else if (portal === "customer") {
				clearPortalQueryCaches("customer", customerUserRef.current?.id);
				clearScrollRestorationCache("/");
				authService.clearCustomerToken();
				setCustomerUser(null);
				setUnreadNotifications(0);
				setAuthNotice("Your session expired. Please sign in again to continue.");
			}
		};
		const onWakeOrOnline = () => {
			const custRefresh = authService.getCustomerRefreshToken();
			const custToken = authService.getCustomerToken();
			if (custRefresh && (!custToken || getJwtRemainingMs(custToken) < 3e5)) refreshCustomer();
			const admRefresh = authService.getAdminRefreshToken();
			const admToken = authService.getAdminToken();
			if (admRefresh && (!admToken || getJwtRemainingMs(admToken) < 3e5)) refreshAdmin();
		};
		const onVisibilityChange = () => {
			if (document.visibilityState === "visible") onWakeOrOnline();
		};
		const onStorageSync = (e) => {
			if (e.key === "maidanlive_customer_refresh_token" && !e.newValue) {
				clearPortalQueryCaches("customer", customerUserRef.current?.id);
				clearScrollRestorationCache();
				setCustomerUser(null);
				setUnreadNotifications(0);
			} else if (e.key === "maidanlive_customer_user_cache") try {
				setCustomerUser(e.newValue ? JSON.parse(e.newValue) : null);
			} catch {
				setCustomerUser(null);
			}
			else if (e.key === "maidanlive_customer_token" && e.newValue && !customerUserRef.current) refreshCustomer();
			if (e.key === "maidanlive_admin_refresh_token" && !e.newValue) {
				clearPortalQueryCaches("admin", adminUserRef.current?.id);
				clearScrollRestorationCache("/admin");
				setAdminUser(null);
				setAdminUnreadNotifications(0);
			} else if (e.key === "maidanlive_admin_user_cache") try {
				setAdminUser(e.newValue ? JSON.parse(e.newValue) : null);
			} catch {
				setAdminUser(null);
			}
			else if (e.key === "maidanlive_admin_token" && e.newValue && !adminUserRef.current) refreshAdmin();
		};
		window.addEventListener("maidanlive:auth-expired", onAuthExpired);
		window.addEventListener("online", onWakeOrOnline);
		document.addEventListener("visibilitychange", onVisibilityChange);
		window.addEventListener("storage", onStorageSync);
		return () => {
			window.removeEventListener("maidanlive:auth-expired", onAuthExpired);
			window.removeEventListener("online", onWakeOrOnline);
			document.removeEventListener("visibilitychange", onVisibilityChange);
			window.removeEventListener("storage", onStorageSync);
		};
	}, [refreshCustomer, refreshAdmin]);
	(0, import_react.useEffect)(() => {
		if (!customerUser) return;
		let disposed = false;
		const customerId = customerUser.id;
		const socket = getSocketClient();
		const joinCustomerRoom = () => {
			authService.ensureFreshCustomerToken().then((freshToken) => {
				if (disposed) return;
				const tok = freshToken || authService.getCustomerToken();
				if (tok) socket.emit("user:join", tok);
			});
		};
		joinCustomerRoom();
		const onNewNotification = (payload) => {
			const notif = payload && "notification" in payload && payload.notification ? payload.notification : payload;
			if (!notif) return;
			if (notif.type === "DIRECT_MESSAGE") return;
			if (notif.userId && String(notif.userId) !== String(customerId)) return;
			setUnreadNotifications((c) => c + 1);
			refreshNotifications();
			if (typeof window !== "undefined" && notif?.title) window.dispatchEvent(new CustomEvent("maidanlive:notification", { detail: {
				portal: "customer",
				notification: notif
			} }));
			const isBackgrounded = typeof document !== "undefined" && document.visibilityState !== "visible";
			if (notif?.title && customerUser.notificationPreferences?.browserPushEnabled !== false && Capacitor.isNativePlatform() && isBackgrounded) {
				const channelId = notif.type === "MATCH_LIVE" ? "live_match_alerts" : notif.type === "MATCH_REMINDER" ? "upcoming_match_reminders" : "general_notifications";
				showNativeInstagramNotification({
					id: notif.id || `notif-${Date.now()}`,
					title: notif.title,
					body: notif.message || "Tap to view on MaidanLive",
					url: resolveNotificationTarget(notif, "customer"),
					tag: `notif-${notif.id || Date.now()}`,
					channelId
				});
			} else if (notif?.title && customerUser.notificationPreferences?.browserPushEnabled !== false && !Capacitor.isNativePlatform() && typeof window !== "undefined" && "Notification" in window && window.Notification.permission === "granted" && isBackgrounded) try {
				new window.Notification(notif.title, {
					body: notif.message,
					icon: "/pwa-192x192.png",
					tag: `notif-${notif.id || Date.now()}`
				});
			} catch {}
		};
		communityService.listFollowing(customerId, true).then((users) => {
			if (!disposed) followingIdsRef.current = new Set(users.map((u) => String(u.id)));
		}).catch(() => {});
		const onFollowChanged = (payload) => {
			if (!payload || String(payload.followerUserId || "") !== String(customerId)) return;
			const targetId = String(payload.targetUserId || "");
			if (!targetId) return;
			if (payload.followStatus === "ACCEPTED") followingIdsRef.current.add(targetId);
			else followingIdsRef.current.delete(targetId);
		};
		const markFollowedUpdateUnseen = (authorUserId) => {
			if (!authorUserId || String(authorUserId) === String(customerId)) return;
			if (!followingIdsRef.current.has(String(authorUserId))) return;
			if (typeof window !== "undefined" && window.location.pathname.startsWith("/updates")) return;
			setHasUnseenUpdates(true);
		};
		const onCommunityPostApproved = (payload) => {
			const authorId = payload?.post?.authorUserId || payload?.authorUserId;
			markFollowedUpdateUnseen(authorId);
		};
		const onCommunityHuddleNew = (payload) => {
			const authorId = payload?.authorUserId || payload?.huddle?.authorUserId;
			markFollowedUpdateUnseen(authorId);
		};
		const onCustomerProfileUpdated = (payload) => {
			if (!payload || String(payload.userId || "") !== String(customerId)) return;
			const prevAvatar = customerUserRef.current?.avatarUrl;
			if (prevAvatar && prevAvatar !== payload.avatarUrl) invalidateCachedImageUrl(prevAvatar);
			if (payload.avatarUrl) invalidateCachedImageUrl(payload.avatarUrl);
			setCustomerUser((prev) => {
				if (!prev) return prev;
				const next = {
					...prev,
					...typeof payload.name === "string" && payload.name.trim() ? { name: payload.name.trim() } : {},
					...typeof payload.username === "string" && payload.username.trim() ? { username: payload.username.trim() } : {},
					...typeof payload.avatarUrl === "string" ? { avatarUrl: payload.avatarUrl } : {}
				};
				authService.saveCustomerUserCache(next);
				return next;
			});
		};
		const onCelebrationNew = (payload) => {
			if (typeof window !== "undefined" && payload) {
				window.dispatchEvent(new CustomEvent("maidanlive:celebration", { detail: {
					portal: "customer",
					celebration: payload
				} }));
				window.dispatchEvent(new CustomEvent("maidanlive:profile-summary-changed"));
			}
		};
		const onEnquiryMessage = (payload) => {
			if (typeof window !== "undefined" && payload) {
				window.dispatchEvent(new CustomEvent("maidanlive:enquiry-message", { detail: payload }));
				window.dispatchEvent(new CustomEvent("maidanlive:profile-summary-changed"));
			}
		};
		const onEnquiryRead = (payload) => {
			if (typeof window !== "undefined" && payload) {
				window.dispatchEvent(new CustomEvent("maidanlive:enquiry-read", { detail: payload }));
				window.dispatchEvent(new CustomEvent("maidanlive:profile-summary-changed"));
			}
		};
		const onDmMessageNotify = (payload) => {
			const msg = payload?.message;
			const convId = String(payload?.conversationId || "");
			if (!msg || !convId) return;
			if (msg.messageType === "system") return;
			if (String(msg.senderUserId || "") === String(customerId)) return;
			const isMutedForMe = Boolean(payload.isMutedForPeer) || Array.isArray(payload.mutedUserIds) && payload.mutedUserIds.includes(String(customerId));
			if (Boolean(payload.isArchivedForPeer) || Array.isArray(payload.archivedUserIds) && payload.archivedUserIds.includes(String(customerId)) || isMutedForMe || payload.shouldNotifyPeer === false) return;
			if (customerUser.notificationPreferences?.directMessages === false) return;
			if (typeof window !== "undefined" && document.visibilityState === "visible" && window.location.pathname === `/messages/${convId}`) return;
			const preview = msg.text || (msg.messageType === "shared_huddle" ? "Shared a Huddle" : msg.messageType === "huddle_mention" ? "Mentioned you in their Huddle" : msg.messageType === "shared_post" ? "Shared a post" : msg.messageType === "shared_reel" ? "Shared a Skill" : msg.messageType === "shared_match" ? "Shared a match" : msg.messageType === "shared_tournament" ? "Shared a tournament" : msg.messageType === "shared_academy" ? "Shared an academy" : msg.messageType === "shared_player" ? "Shared a player ID" : msg.messageType === "group_invite" ? "Shared a group invite" : msg.messageType === "audio" ? "Sent a voice note" : msg.messageType === "image" ? "Sent a photo" : msg.messageType === "video" ? "Sent a video" : "New message");
			const senderLabel = payload.senderName || "New message";
			const title = payload.conversationType === "group" && payload.groupName ? `${senderLabel} · ${payload.groupName}` : payload.conversationStatus === "REQUEST" ? `Message request from ${senderLabel}` : senderLabel;
			const dmNotif = {
				id: `dm-${msg.id || Date.now()}`,
				userId: String(customerId),
				type: "DIRECT_MESSAGE",
				title,
				message: preview,
				entityType: "DirectConversation",
				entityId: convId,
				link: `/messages/${convId}`,
				isRead: false,
				createdAt: (/* @__PURE__ */ new Date()).toISOString()
			};
			if (typeof window !== "undefined") window.dispatchEvent(new CustomEvent("maidanlive:notification", { detail: {
				portal: "customer",
				notification: dmNotif
			} }));
			const isAppBackgrounded = typeof document !== "undefined" && document.visibilityState !== "visible";
			if (customerUser.notificationPreferences?.browserPushEnabled !== false && Capacitor.isNativePlatform() && (isAppBackgrounded || window.location.pathname !== `/messages/${convId}`)) showNativeInstagramNotification({
				id: dmNotif.id,
				title,
				body: preview,
				url: `/messages/${convId}`,
				tag: `dm-${convId}`,
				channelId: "chat_messages",
				senderAvatar: payload.senderAvatar
			});
			else if (customerUser.notificationPreferences?.browserPushEnabled !== false && !Capacitor.isNativePlatform() && typeof window !== "undefined" && "Notification" in window && window.Notification.permission === "granted" && isAppBackgrounded) try {
				new window.Notification(title, {
					body: preview,
					icon: payload.senderAvatar || "/pwa-192x192.png",
					tag: `dm-${convId}`
				});
			} catch {}
		};
		const onVisibility = () => {
			if (document.visibilityState === "visible") {
				joinCustomerRoom();
				socket.emit("user:heartbeat");
			}
		};
		const heartbeatTimer = window.setInterval(() => {
			if (document.visibilityState === "visible") socket.emit("user:heartbeat");
		}, 3e4);
		const onNotificationDeleted = (payload) => {
			if (typeof payload?.unreadCount === "number") setUnreadNotifications(Math.max(0, payload.unreadCount));
			else refreshNotifications();
		};
		socket.on("connect", joinCustomerRoom);
		socket.io?.on?.("reconnect", joinCustomerRoom);
		socket.on("notification:new", onNewNotification);
		socket.on("notification:deleted", onNotificationDeleted);
		socket.on("dm:message", onDmMessageNotify);
		socket.on("community:follow-changed", onFollowChanged);
		socket.on("community:post:approved", onCommunityPostApproved);
		socket.on("community:huddle:new", onCommunityHuddleNew);
		socket.on("user:profile-updated", onCustomerProfileUpdated);
		socket.on("celebration:new", onCelebrationNew);
		socket.on("enquiry:message", onEnquiryMessage);
		socket.on("enquiry:read", onEnquiryRead);
		window.addEventListener("online", joinCustomerRoom);
		document.addEventListener("visibilitychange", onVisibility);
		return () => {
			disposed = true;
			window.clearInterval(heartbeatTimer);
			socket.off("connect", joinCustomerRoom);
			socket.io?.off?.("reconnect", joinCustomerRoom);
			socket.off("notification:new", onNewNotification);
			socket.off("notification:deleted", onNotificationDeleted);
			socket.off("dm:message", onDmMessageNotify);
			socket.off("community:follow-changed", onFollowChanged);
			socket.off("community:post:approved", onCommunityPostApproved);
			socket.off("community:huddle:new", onCommunityHuddleNew);
			socket.off("user:profile-updated", onCustomerProfileUpdated);
			socket.off("celebration:new", onCelebrationNew);
			socket.off("enquiry:message", onEnquiryMessage);
			socket.off("enquiry:read", onEnquiryRead);
			window.removeEventListener("online", joinCustomerRoom);
			document.removeEventListener("visibilitychange", onVisibility);
			if (adminUserRef.current?.id !== customerId) socket.emit("user:leave", { userId: customerId });
		};
	}, [
		customerUser?.id,
		customerUser?.notificationPreferences?.browserPushEnabled,
		customerUser?.notificationPreferences?.directMessages,
		refreshNotifications
	]);
	(0, import_react.useEffect)(() => {
		if (!customerUser?.id) return;
		const enabled = customerUser.notificationPreferences?.browserPushEnabled !== false;
		if (Capacitor.isNativePlatform()) {
			if (enabled) {
				syncNativePushRegistration("customer", {
					requestIfNeeded: true,
					syncOnly: true,
					userId: customerUser.id
				});
				syncNativeBackgroundFeedConfig("customer", customerUser.id);
			} else clearNativeBackgroundNotifications();
			return;
		}
		if (enabled && typeof window !== "undefined" && "Notification" in window && window.Notification.permission === "granted") subscribeToWebPush("customer").catch(() => {});
	}, [customerUser?.id, customerUser?.notificationPreferences?.browserPushEnabled]);
	(0, import_react.useEffect)(() => {
		if (!adminUser) return;
		let disposed = false;
		const adminId = adminUser.id;
		const socket = getSocketClient();
		const joinAdminRoom = () => {
			authService.ensureFreshAdminToken().then((freshToken) => {
				if (disposed) return;
				const tok = freshToken || authService.getAdminToken();
				if (tok) socket.emit("user:join", tok);
			});
		};
		joinAdminRoom();
		const onNewAdminNotification = (payload) => {
			const notif = payload && "notification" in payload && payload.notification ? payload.notification : payload;
			if (!notif) return;
			if (notif.type === "DIRECT_MESSAGE") return;
			if (notif.userId && String(notif.userId) !== String(adminId)) return;
			refreshAdminNotifications();
			if (typeof window !== "undefined" && notif?.title) window.dispatchEvent(new CustomEvent("maidanlive:notification", { detail: {
				portal: "admin",
				notification: notif
			} }));
		};
		const onAdminProfileUpdated = (payload) => {
			if (!payload || String(payload.userId || "") !== String(adminId)) return;
			setAdminUser((prev) => {
				if (!prev) return prev;
				const next = {
					...prev,
					...typeof payload.name === "string" && payload.name.trim() ? { name: payload.name.trim() } : {},
					...typeof payload.username === "string" && payload.username.trim() ? { username: payload.username.trim() } : {},
					...typeof payload.avatarUrl === "string" ? { avatarUrl: payload.avatarUrl } : {}
				};
				authService.saveAdminUserCache(next);
				return next;
			});
		};
		const onAdminNotificationDeleted = () => {
			refreshAdminNotifications();
		};
		socket.on("connect", joinAdminRoom);
		socket.io?.on?.("reconnect", joinAdminRoom);
		socket.on("notification:new", onNewAdminNotification);
		socket.on("notification:deleted", onAdminNotificationDeleted);
		socket.on("user:profile-updated", onAdminProfileUpdated);
		return () => {
			disposed = true;
			socket.off("connect", joinAdminRoom);
			socket.io?.off?.("reconnect", joinAdminRoom);
			socket.off("notification:new", onNewAdminNotification);
			socket.off("notification:deleted", onAdminNotificationDeleted);
			socket.off("user:profile-updated", onAdminProfileUpdated);
			if (customerUserRef.current?.id !== adminId) socket.emit("user:leave", { userId: adminId });
		};
	}, [adminUser?.id, refreshAdminNotifications]);
	(0, import_react.useEffect)(() => {
		if (!adminUser?.id) return;
		syncNativePushRegistration("admin", {
			requestIfNeeded: adminUser.notificationPreferences?.browserPushEnabled !== false,
			syncOnly: true
		});
	}, [adminUser?.id, adminUser?.notificationPreferences?.browserPushEnabled]);
	const updateCustomerUser = (0, import_react.useCallback)((user) => {
		authService.saveCustomerUserCache(user);
		setCustomerUser(user);
	}, []);
	const loginCustomer = (0, import_react.useCallback)(async (identifier, password, totpCode) => {
		const res = await authService.loginCustomer({
			identifier,
			email: identifier,
			password,
			totpCode
		});
		if (res.requires2FA) return {
			requires2FA: true,
			message: res.message
		};
		const prevId = customerUserRef.current?.id;
		if (prevId && prevId !== res.user.id) clearPortalQueryCaches("customer", prevId);
		authService.saveCustomerToken(res.token);
		authService.saveCustomerUserCache(res.user);
		setAuthNotice(null);
		setCustomerUser(res.user);
		refreshNotifications();
		return { user: res.user };
	}, [refreshNotifications]);
	const completeCustomerSession = (0, import_react.useCallback)((payload) => {
		clearPortalQueryCaches("customer", customerUserRef.current?.id);
		authService.saveCustomerToken(payload.token);
		if (payload.refreshToken) authService.saveCustomerRefreshToken(payload.refreshToken);
		authService.saveCustomerUserCache(payload.user);
		authService.clearPendingVerificationToken();
		setAuthNotice(null);
		setCustomerUser(payload.user);
		setUnreadNotifications(0);
		return payload.user;
	}, []);
	const registerCustomer = (0, import_react.useCallback)(async (payload) => {
		const res = await authService.registerCustomer(payload);
		if (res.token && res.user && !res.requiresVerification) completeCustomerSession({
			token: res.token,
			refreshToken: res.refreshToken,
			user: res.user
		});
		return res;
	}, [completeCustomerSession]);
	const logoutCustomer = (0, import_react.useCallback)(() => {
		const leavingId = customerUserRef.current?.id;
		if (leavingId && adminUserRef.current?.id !== leavingId) getSocketClient().emit("user:leave", { userId: leavingId });
		followingIdsRef.current.clear();
		setHasUnseenUpdates(false);
		clearPortalQueryCaches("customer", leavingId);
		clearScrollRestorationCache();
		unsubscribeNativePushToken("customer").catch(() => {});
		authService.logoutSession("customer").catch(() => {});
		authService.clearCustomerToken();
		setAuthNotice(null);
		setCustomerUser(null);
		setUnreadNotifications(0);
	}, []);
	const loginAdmin = (0, import_react.useCallback)(async (email, password, totpCode) => {
		const res = await authService.loginAdmin({
			email,
			password,
			totpCode
		});
		if (res.requires2FA) return {
			requires2FA: true,
			message: res.message
		};
		const prevAdminId = adminUserRef.current?.id;
		if (prevAdminId && prevAdminId !== res.user.id) clearPortalQueryCaches("admin", prevAdminId);
		authService.saveAdminToken(res.token);
		authService.saveAdminUserCache(res.user);
		setAdminUser(res.user);
		refreshAdminNotifications();
		return { user: res.user };
	}, [refreshAdminNotifications]);
	const bootstrapSuperAdmin = (0, import_react.useCallback)(async (payload) => {
		const res = await authService.bootstrapSuperAdmin(payload);
		clearPortalQueryCaches("admin", adminUserRef.current?.id);
		authService.saveAdminToken(res.token);
		authService.saveAdminUserCache(res.user);
		setAdminUser(res.user);
		setAdminUnreadNotifications(0);
		return res.user;
	}, []);
	const logoutAdmin = (0, import_react.useCallback)(() => {
		const leavingId = adminUserRef.current?.id;
		if (leavingId && customerUserRef.current?.id !== leavingId) getSocketClient().emit("user:leave", { userId: leavingId });
		clearPortalQueryCaches("admin", leavingId);
		clearScrollRestorationCache("/admin");
		unsubscribeNativePushToken("admin").catch(() => {});
		authService.logoutSession("admin").catch(() => {});
		authService.clearAdminToken();
		setAdminUser(null);
		setAdminUnreadNotifications(0);
	}, []);
	return /* @__PURE__ */ (0, import_jsx_runtime.jsx)(AuthContext.Provider, {
		value: {
			customerUser,
			customerLoading,
			adminUser,
			adminLoading,
			authNotice,
			clearAuthNotice,
			unreadNotifications,
			adminUnreadNotifications,
			hasUnseenUpdates,
			clearUnseenUpdates,
			refreshNotifications,
			adjustUnreadNotifications,
			setUnreadNotificationsCount,
			refreshAdminNotifications,
			updateCustomerUser,
			loginCustomer,
			registerCustomer,
			completeCustomerSession,
			logoutCustomer,
			refreshCustomer,
			loginAdmin,
			bootstrapSuperAdmin,
			logoutAdmin,
			refreshAdmin
		},
		children
	});
}
// src/hooks/useAuth.ts
function useAuth() {
	const ctx = (0, import_react.useContext)(AuthContext);
	if (!ctx) throw new Error("useAuth must be used inside an AuthProvider.");
	return ctx;
}
export { getDefaultState as _, unsubscribeFromWebPush as a, useScrollRestoration as c, getNotificationId as d, isNotificationDeleted as f, startQueryPersistence as g, appQueryClient as h, subscribeToWebPush as i, authService as l, unmarkNotificationDeleted as m, AuthProvider as n, resolveNotificationTarget as o, markNotificationDeleted as p, initializeNativePushListeners as r, clearScrollRestorationCache as s, useAuth as t, filterOutDeletedNotifications as u };
