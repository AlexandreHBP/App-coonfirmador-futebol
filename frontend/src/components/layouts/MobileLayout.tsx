/** Layout das telas logadas: topo com grupo + sino, conteúdo e navegação inferior. */
import { Link, NavLink, Outlet, useMatch } from "react-router";
import { NotificationsDropdown } from "@/components/common";
import { useAuth } from "@/hooks/useAuth";
import { useContext, type ReactNode } from "react";
import { GroupContext } from "@/contexts/GroupProvider";

const tab = ({ isActive }: { isActive: boolean }) =>
  `flex min-h-14 flex-1 flex-col items-center justify-center text-xs font-medium ${isActive ? "text-brand-600" : "text-gray-500"}`;

export default function MobileLayout({ children }: { children?: ReactNode }) {
  const { scope, groupId: scopedGroupId } = useAuth();
  const group = useContext(GroupContext);
  const inGroup = useMatch("/grupos/:groupId/*");
  const groupId = group?.groupId ?? scopedGroupId;
  const homeTo = scope === "group" && scopedGroupId ? `/grupos/${scopedGroupId}` : "/grupos";

  return (
    <div className="mx-auto flex min-h-screen w-full max-w-xl flex-col bg-gray-50">
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-gray-200 bg-white px-4 py-2">
        <Link to={homeTo} className="min-w-0 truncate text-base font-semibold text-gray-900">
          ⚽ {inGroup && group?.group ? group.group.name : "Meus rachas"}
        </Link>
        <NotificationsDropdown />
      </header>
      <main className="flex-1 px-4 pb-24 pt-4">
        {children ?? <Outlet />}
      </main>
      <nav className="fixed bottom-0 left-1/2 z-30 flex w-full max-w-xl -translate-x-1/2 border-t border-gray-200 bg-white" aria-label="Navegação">
        {scope !== "group" && <NavLink to="/grupos" end className={tab}><span aria-hidden>🏟️</span>Rachas</NavLink>}
        {groupId && inGroup && <NavLink to={`/grupos/${groupId}`} end className={tab}><span aria-hidden>⚽</span>Jogo</NavLink>}
        {groupId && inGroup && group?.isAdmin && <NavLink to={`/grupos/${groupId}/admin`} className={tab}><span aria-hidden>🛠️</span>Admin</NavLink>}
        {groupId && inGroup && <NavLink to={`/grupos/${groupId}/historico`} className={tab}><span aria-hidden>📅</span>Histórico</NavLink>}
        <NavLink to="/avisos" className={tab}><span aria-hidden>🔔</span>Avisos</NavLink>
        <NavLink to="/perfil" className={tab}><span aria-hidden>👤</span>Perfil</NavLink>
      </nav>
    </div>
  );
}
