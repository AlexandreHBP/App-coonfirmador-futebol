/** Grupo atual (da URL) e o papel do usuário nele. */
import { createContext, useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { GroupService } from "@/services/group.service";
import { getErrorMessage, getErrorStatus } from "@/utils/error.utils";
import type { Group } from "@/types/models/group";

export interface GroupContextValue {
  group: Group | null;
  groupId: number;
  isAdmin: boolean;
  loading: boolean;
  notFound: boolean;
  error: string;
  reload: () => Promise<void>;
  setGroup: (group: Group) => void;
}

export const GroupContext = createContext<GroupContextValue | undefined>(undefined);

export function GroupProvider({ groupId, children }: { groupId: number; children: ReactNode }) {
  const [group, setGroup] = useState<Group | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);
  const [error, setError] = useState("");

  const reload = useCallback(async () => {
    try {
      setGroup(await GroupService.findOne(groupId));
      setNotFound(false);
      setError("");
    } catch (err) {
      if (getErrorStatus(err) === 404) setNotFound(true);
      else setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [groupId]);

  useEffect(() => {
    setLoading(true);
    setGroup(null);
    void reload();
  }, [reload]);

  const value = useMemo<GroupContextValue>(
    () => ({ group, groupId, isAdmin: group?.myRole === "admin", loading, notFound, error, reload, setGroup }),
    [group, groupId, loading, notFound, error, reload],
  );
  return <GroupContext.Provider value={value}>{children}</GroupContext.Provider>;
}
