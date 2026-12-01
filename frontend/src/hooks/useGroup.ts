import { useContext } from "react";
import { GroupContext } from "@/contexts/GroupProvider";

export function useGroup() {
  const ctx = useContext(GroupContext);
  if (!ctx) throw new Error("useGroup deve ser usado dentro de GroupProvider");
  return ctx;
}
