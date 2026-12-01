import { Alert } from "@/components/common";
import type { Match, MyAttendance } from "@/types/models/match";
import { formatShort } from "@/utils/date.utils";

export default function DeadlineBannerSection({ match, myAttendance }: { match: Match; myAttendance: MyAttendance | null }) {
  if (match.status !== "scheduled") return null;
  const deadline = formatShort(match.responseDeadlineAt, match.timezone);
  if (!match.canPlayerChange) {
    return <Alert tone="warning">Prazo encerrado: fale com o administrador para alterar sua resposta.</Alert>;
  }
  if (!myAttendance) {
    return <Alert tone="warning">Você ainda não respondeu. Prazo até {deadline}.</Alert>;
  }
  return <Alert tone="info">Você pode mudar sua resposta até {deadline}.</Alert>;
}
