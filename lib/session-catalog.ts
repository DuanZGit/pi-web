import {
  attachSessionProjectInfo,
  getSessionListVersion,
  listAllSessions,
  listSessionSummaries,
  mergeSessionLists,
} from "./session-reader";
import {
  getAwaitingInputRpcSessionIds,
  getCompletionNotificationSuppressedRpcSessionIds,
  getRpcSessionInfos,
  getRunningRpcSessionIds,
  withSubagentDisplayStatus,
} from "./rpc-manager";
import type { SessionCatalogPayload } from "./session-catalog-types";

/**
 * The session list the sidebar loads, shared by GET /api/sessions and the
 * server-rendered page so the first HTML already carries the rows.
 */
export async function loadSessionCatalog(
  options: { summary?: boolean; force?: boolean; onPhase?: (name: string) => void } = {},
): Promise<SessionCatalogPayload> {
  const { summary = false, force = false, onPhase } = options;
  const persistedSessionsPromise = summary
    ? listSessionSummaries(onPhase)
    : listAllSessions({ force, onPhase });
  // Capture before awaiting: mutations during the scan still require a later refresh.
  const sessionListVersion = getSessionListVersion();
  const [persistedSessions, runtimeSessions] = await Promise.all([
    persistedSessionsPromise,
    attachSessionProjectInfo(getRpcSessionInfos()),
  ]);
  onPhase?.("runtime");
  return {
    sessions: withSubagentDisplayStatus(mergeSessionLists(persistedSessions, runtimeSessions)),
    sessionListVersion,
    runningSessionIds: getRunningRpcSessionIds(),
    awaitingInputSessionIds: getAwaitingInputRpcSessionIds(),
    completionNotificationSuppressedSessionIds: getCompletionNotificationSuppressedRpcSessionIds(),
  };
}
