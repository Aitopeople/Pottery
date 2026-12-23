import { UserPlus } from "lucide-react";
import { useEffect, useId, useMemo, useState } from "react";
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { PageShell } from "@/components/ui/page-shell";
import { Pagination } from "@/components/ui/pagination";
import { VStack } from "@/components/ui/stack";
import { Tabs, TabsList, TabsPanel, TabsTab } from "@/components/ui/tabs";
import { useToast } from "@/components/ui/toast";
import { useFormat } from "@/components/ui/pottery-provider";
import { josa, type Format } from "@/lib/format";
import { useTableQuery, type TableQueryRouter } from "@/lib/table-query";
import { ListEmpty } from "../shared/parts/ListEmpty";
import { ListError } from "../shared/parts/ListError";
import { ALL, ListToolbar } from "../shared/parts/ListToolbar";
import { contentIn, type Row } from "./content";
import { InviteDialog } from "./parts/InviteDialog";
import { contactHeader, MemberContact } from "./parts/MemberContact";
import { type MemberColumn, MemberTable } from "./parts/MemberTable";
import { PendingInvites } from "./parts/PendingInvites";
import { RemoveMember, type RemoveTarget } from "./parts/RemoveMember";
import { RoleControl } from "./parts/RoleControl";
import { RoleTable } from "./parts/RoleTable";
import { lastOfGuard, seatsUsed } from "./parts/rules";
import { SeatUsage } from "./parts/SeatUsage";
import type { Invite, InviteResult, MemberField, MembersContent, MembersServices } from "./parts/types";
import {
  guardNote,
  inviteLabel,
  invitesSentToast,
  leaveLabel,
  removedToast,
  removeLabel,
  resentToast,
  revokedToast,
  roleChangedToast,
  roleFailedTitle,
  tabLabels,
} from "./parts/words";

export interface MembersPageProps extends MembersServices {
  /** Who is here: the people and the place, the roles, the guarded role, what the viewer may do (content.ts). */
  content?: MembersContent<Row>;
  /** `loading` before the first answer, `error` when it failed. Your loader's state; passed in, so each state can be shown alone. */
  status?: "ready" | "loading" | "error";
  /** Load again after an error. */
  onRetry?: () => void;
  /** Leads to where seats are bought (the billing page). */
  onManageSeats?: () => void;
  /** The app's router, so links and Back change the list. See `TableQueryRouter` in `@/lib/table-query`. */
  router?: TableQueryRouter;
  /** The search when the address bar has none. */
  defaultQuery?: string;
  /** Members per page. */
  pageSize?: number;
  /** The moment activity and expiry are counted from. The current time, unless a story fixes it. */
  now?: Date;
}

type Tab = "members" | "invites" | "roles";
/** The members tab's own filters in the URL: `?q=…&role=…`. */
type MemberFilters = { q: string; role: string };

const DAY = 24 * 3_600_000;

/** A field's value in its cell, by its kind; a missing value says so in words. */
function fieldCell(f: Format, value: unknown, kind: MemberField<Row>["kind"], now: Date) {
  if (value === undefined || value === null || value === "") {
    return kind === "since" ? (
      <span className="text-fg-subtle whitespace-nowrap">{f.text({ en: "Not yet", ko: "아직 없음" })}</span>
    ) : (
      <span className="text-fg-subtle">
        <span aria-hidden>–</span>
        <span className="sr-only">{f.text({ en: "None", ko: "없음" })}</span>
      </span>
    );
  }
  if (kind === "since" && value instanceof Date) return <span className="whitespace-nowrap">{f.relative(value, now)}</span>;
  if (kind === "day" && value instanceof Date) return <span className="whitespace-nowrap">{f.day(value, "short")}</span>;
  if (kind === "date" && value instanceof Date) return <span className="whitespace-nowrap">{f.date(value, "short")}</span>;
  // A floor, so a long value wraps into lines of words instead of one word a line on a narrow screen.
  return <span className="block min-w-[min(10rem,100%)] break-keep wrap-anywhere">{String(value)}</span>;
}

/**
 * Members page: who is in this workspace, and what each of them can do. The frame is PageShell's: the h1 and the
 * place under it, "Invite" as the header's one action, then the seats, then a tab each for the members, the
 * invitations waiting and (with permissions) the roles, each with its count. Everything about the people comes
 * from `content`.
 *
 * Changes apply row by row and say what happened in place. The page works out from the rows who is the last
 * member of the guarded role and blocks changing or removing them, saying why and what to do first; the
 * service may still refuse. The tab, page, search and role filter live in the URL (`useTableQuery`). The page
 * never fetches: it calls the services it is given and shows what comes back. Needs a ToastProvider around the
 * app, for the notices that a change is done.
 */
export function MembersPage({
  content: given,
  router,
  status = "ready",
  onRetry = () => {},
  invite,
  changeRole,
  removeMember,
  resendInvite,
  revokeInvite,
  revealContact,
  onManageSeats,
  defaultQuery = "",
  pageSize = 10,
  now: fixedNow,
}: MembersPageProps) {
  const f = useFormat();
  const content = useMemo(() => given ?? contentIn(f), [given, f]);
  const toast = useToast();
  const now = useMemo(() => fixedNow ?? new Date(), [fixedNow]);
  const { entity, text, roles, guard, can, fields, permissions } = content;
  const tabs: Tab[] = permissions?.length ? ["members", "invites", "roles"] : ["members", "invites"];
  const q = useTableQuery<MemberFilters>(
    { page: 1, pageSize, sort: null, tab: "members", filters: { q: defaultQuery, role: ALL } },
    { sync: "url", router, allowed: { tabs } },
  );
  const tab = (q.state.tab ?? "members") as Tab;
  const query = q.state.filters.q ?? "";
  const roleFilter = q.state.filters.role || ALL;

  // The sample's own store of the rows the services changed. With a server, the loader fetches again after each
  // change instead (queryClient.invalidateQueries), and these go.
  const [members, setMembers] = useState(content.members);
  const [invites, setInvites] = useState(content.invites);
  const [loaded, setLoaded] = useState(content);
  if (loaded.members !== content.members || loaded.invites !== content.invites) {
    setLoaded(content);
    setMembers(content.members);
    setInvites(content.invites);
  }

  const [inviting, setInviting] = useState(false);
  const [removing, setRemoving] = useState<(RemoveTarget & { id: string }) | null>(null);
  const [changing, setChanging] = useState<Record<string, string>>({});
  const [busyInvite, setBusyInvite] = useState<string | null>(null);
  const [failure, setFailure] = useState<{ title: string; description: string } | null>(null);
  const failureId = useId();

  const roleLabel = (value: string) => roles.find((r) => r.value === value)?.label ?? value;
  const guardLabel = roleLabel(guard.role);
  const last = lastOfGuard(members, guard.role);
  const viewer = members.find((m) => m.id === content.you);
  const labels = tabLabels(f, entity);
  const { other } = entity.en;
  const { noun } = entity.ko;
  const loadingLabel = f.text({ en: `Loading ${other}`, ko: `${josa(noun, "을/를")} 불러오고 있어요` });
  const tryAgain = f.text({ en: "Check your connection and try again.", ko: "연결을 확인하고 다시 시도해 주세요." });

  // ↓ Your loader goes here, given q.state: it answers one page of the members that match, and the counts.
  //   The filter below stands in for it, so the template runs on content alone.
  const needle = query.trim().toLowerCase();
  const searched = fields.filter((field) => field.searchable).map((field) => field.key);
  const matched = members.filter(
    (m) =>
      (roleFilter === ALL || m.role === roleFilter) &&
      (!needle || [m.name, m.email, ...searched.map((k) => String(m[k] ?? ""))].some((v) => v.toLowerCase().includes(needle))),
  );
  const pageCount = Math.max(1, Math.ceil(matched.length / q.state.pageSize));
  const page = Math.min(q.state.page, pageCount);
  const rows = matched.slice((page - 1) * q.state.pageSize, page * q.state.pageSize);
  const { setPage } = q;
  useEffect(() => {
    if (status === "ready" && q.state.page > pageCount) setPage(pageCount);
  }, [status, q.state.page, pageCount, setPage]);

  const narrowed = needle !== "" || roleFilter !== ALL;
  const onlyYou = status === "ready" && members.every((m) => m.id === content.you);
  // Search and the role filter earn their place once the people do not fit one page.
  const toolbar = status !== "error" && !onlyYou && (members.length > q.state.pageSize || narrowed);
  const manages = can.invite || can.changeRole || can.remove;
  const used = seatsUsed(members, invites, now);

  const changeMemberRole = async (member: Row, next: string) => {
    setFailure(null);
    setChanging((c) => ({ ...c, [member.id]: next }));
    try {
      await changeRole(member.id, next);
      setMembers((list) => list.map((m) => (m.id === member.id ? { ...m, role: next } : m)));
      toast.add({ title: roleChangedToast(f, member.name, roleLabel(next)) });
    } catch {
      // The control goes back to the role the member still has, and the page says so.
      setFailure({ title: roleFailedTitle(f, member.name, roleLabel(member.role)), description: tryAgain });
    } finally {
      setChanging(({ [member.id]: _, ...rest }) => rest);
    }
  };

  const remove = async () => {
    if (!removing) return;
    await removeMember(removing.id);
    setMembers((list) => list.filter((m) => m.id !== removing.id));
    toast.add({ title: removedToast(f, removing.name, entity.place, removing.self) });
    setRemoving(null);
  };

  const invited = (result: InviteResult, role: string) => {
    const sent = result.results.filter((r) => r.outcome === "sent").map((r) => r.email);
    const added: Invite[] = sent.map((email) => ({
      id: `invite-${email}`,
      email,
      role,
      invitedBy: viewer?.name ?? "",
      sentAt: now,
      expiresAt: new Date(now.getTime() + content.invite.expiresInDays * DAY),
    }));
    // An address invited again replaces its old (expired) invitation.
    setInvites((list) => [...added, ...list.filter((i) => !sent.includes(i.email))]);
    if (sent.length > 0 && sent.length === result.results.length) toast.add({ title: invitesSentToast(f, sent.length) });
  };

  const resend = async (inv: Invite) => {
    setFailure(null);
    setBusyInvite(inv.id);
    try {
      await resendInvite(inv.id);
      const expiresAt = new Date(now.getTime() + content.invite.expiresInDays * DAY);
      setInvites((list) => list.map((i) => (i.id === inv.id ? { ...i, sentAt: now, expiresAt } : i)));
      toast.add({ title: resentToast(f, inv.email, f.date(expiresAt, "short")) });
    } catch {
      setFailure({ title: f.text({ en: `Couldn't resend the invitation to ${inv.email}`, ko: `${inv.email} 초대를 다시 보내지 못했어요` }), description: tryAgain });
    } finally {
      setBusyInvite(null);
    }
  };

  const revoke = async (inv: Invite) => {
    setFailure(null);
    setBusyInvite(inv.id);
    try {
      await revokeInvite(inv.id);
      setInvites((list) => list.filter((i) => i.id !== inv.id));
      toast.add({ title: revokedToast(f, inv.email) });
    } catch {
      setFailure({ title: f.text({ en: `Couldn't revoke the invitation to ${inv.email}`, ko: `${inv.email} 초대를 취소하지 못했어요` }), description: tryAgain });
    } finally {
      setBusyInvite(null);
    }
  };

  const contacts = new Map(content.contacts.map((c) => [c.member, c]));
  const columns: MemberColumn<Row>[] = [
    {
      key: "role", minWidth: 184,
      header: f.text({ en: "Role", ko: "역할" }),
      cell: (m) => (
        <RoleControl
          name={m.name}
          value={changing[m.id] ?? m.role}
          roles={roles}
          editable={can.changeRole}
          // Said to the people who could act on it; to the others the role is plain text like every other.
          locked={can.changeRole && last.has(m.id) ? guardNote(f, guardLabel) : undefined}
          pending={m.id in changing}
          onChange={(next) => changeMemberRole(m, next)}
        />
      ),
    },
    ...fields.map((field) => ({ key: field.key, header: field.header, cell: (m: Row) => fieldCell(f, m[field.key], field.kind, now) })),
    // The Korean example's part: its values come from f.text({ en: [], ko: [...] }), so English has no column.
    ...(contacts.size > 0
      ? [
          {
            key: "contact", minWidth: 168,
            header: contactHeader(f),
            cell: (m: Row) => {
              const c = contacts.get(m.id);
              return c ? <MemberContact name={m.name} masked={c.masked} reveal={revealContact && (() => revealContact(m.id))} /> : fieldCell(f, undefined, "text", now);
            },
          },
        ]
      : []),
    ...(can.remove
      ? [
          {
            key: "actions", width: 120,
            header: <span className="sr-only">{f.text({ en: "Actions", ko: "작업" })}</span>,
            align: "right" as const,
            cell: (m: Row) => {
              const self = m.id === content.you;
              return (
                <Button
                  variant="ghost"
                  size="sm"
                  aria-label={self ? leaveLabel(f, entity.place) : removeLabel(f, m.name)}
                  onClick={() => setRemoving({ id: m.id, name: m.name, self, blockedBy: last.has(m.id) ? guardLabel : undefined })}
                >
                  {self ? f.text({ en: "Leave", ko: "나가기" }) : f.text({ en: "Remove", ko: "내보내기" })}
                </Button>
              );
            },
          },
        ]
      : []),
  ];

  const admins = members
    .filter((m) => m.role === guard.role)
    .map((m) => m.name)
    .join(", ");
  const openInvite = () => setInviting(true);
  const loadError = (
    <ListError
      title={f.text({ en: `Couldn't load the ${other}`, ko: `${josa(noun, "을/를")} 불러오지 못했어요` })}
      description={f.text({
        en: "The connection to the server was lost. Check your network and try again.",
        ko: "서버와 연결이 끊겼어요. 네트워크를 확인하고 다시 시도해 주세요.",
      })}
      onRetry={onRetry}
    />
  );
  const counts: Record<Tab, number | undefined> = { members: members.length, invites: invites.length, roles: undefined };

  return (
    <PageShell scrollbarGutter="stable" title={text.title} description={entity.place} actions={can.invite && <Button onClick={openInvite}><UserPlus aria-hidden size={16} />{inviteLabel(f, entity)}</Button>}>
      {!manages && (
        <Alert tone="info">
          <AlertDescription>
            {f.text({
              en: `You can see who's in ${entity.place}. To invite people or change a role, ask ${admins || "an administrator"} (${guardLabel}).`,
              ko: `${entity.place}에 누가 있는지 볼 수 있어요. 초대하거나 역할을 바꾸려면 ${admins || "관리자"}(${guardLabel})에게 요청해 주세요.`,
            })}
          </AlertDescription>
        </Alert>
      )}
      {content.seats && status === "ready" && <SeatUsage used={used} limit={content.seats.limit} onManageSeats={manages ? onManageSeats : undefined} />}
      {failure && (
        <Alert tone="danger" aria-labelledby={failureId}>
          <AlertTitle id={failureId}>{failure.title}</AlertTitle>
          <AlertDescription>{failure.description}</AlertDescription>
          <div className="mt-xs">
            <Button variant="ghost" size="sm" onClick={() => setFailure(null)}>
              {f.text({ en: "Dismiss", ko: "닫기" })}
            </Button>
          </div>
        </Alert>
      )}
      <Tabs value={tab} onValueChange={(next) => q.setTab(String(next))}>
        <TabsList aria-label={f.text({ en: `${labels.members}, invitations and roles`, ko: `${labels.members}, 초대, 역할` })}>
          {tabs.map((t) => (
            <TabsTab key={t} value={t} className="shrink-0 whitespace-nowrap">
              {labels[t]}
              {status === "ready" && counts[t] !== undefined && <span className="ms-2xs tabular-nums text-fg-subtle"> {counts[t]}</span>}
            </TabsTab>
          ))}
        </TabsList>
        <TabsPanel value="members">
          <VStack gap="md">
            {toolbar && (
              <div className="flex flex-col gap-sm md:flex-row md:items-center">
                <ListToolbar
                  query={query}
                  onQueryChange={(next) => q.setFilters((filters) => ({ ...filters, q: next }))}
                  searchPlaceholder={text.searchPlaceholder}
                  searchLabel={f.text({ en: `Search ${other}`, ko: `${noun} 검색` })}
                  filter={{
                    label: f.text({ en: "Role", ko: "역할" }),
                    allLabel: f.text({ en: "All roles", ko: "모든 역할" }),
                    options: roles.map((r) => ({ value: r.value, label: r.label })),
                    value: roleFilter,
                    onChange: (next) => q.setFilters((filters) => ({ ...filters, role: next })),
                  }}
                />
              </div>
            )}
            {status === "error" ? (
              loadError
            ) : onlyYou ? (
              <ListEmpty
                kind="first-use"
                title={text.onlyYou.title}
                description={text.onlyYou.description}
                action={can.invite && <Button variant="secondary" onClick={openInvite}>{text.onlyYou.action}</Button>}
              />
            ) : status === "ready" && matched.length === 0 ? (
              <ListEmpty kind="no-results" query={query} filtered={roleFilter !== ALL} onClear={() => q.setFilters({ q: "", role: ALL })} />
            ) : (
              <>
                <MemberTable
                  label={f.text({ en: `${labels.members} of ${entity.place}`, ko: `${entity.place} ${noun} 목록` })}
                  members={status === "loading" ? [] : rows}
                  you={content.you}
                  columns={columns}
                  loading={status === "loading"}
                  loadingRows={Math.min(q.state.pageSize, 8)}
                  loadingLabel={loadingLabel}
                />
                {status === "ready" && pageCount > 1 && (
                  <Pagination
                    page={page}
                    pageCount={pageCount}
                    onPageChange={setPage}
                    labels={f.text({ en: undefined, ko: { navigation: `${noun} 목록 페이지`, previous: "이전", next: "다음", previousPage: "이전 페이지", nextPage: "다음 페이지" } })}
                  />
                )}
              </>
            )}
          </VStack>
        </TabsPanel>
        <TabsPanel value="invites">
          {status === "error" ? (
            loadError
          ) : status === "ready" && invites.length === 0 ? (
            <ListEmpty
              kind="first-use"
              title={f.text({ en: "No invitations waiting", ko: "기다리는 초대가 없어요" })}
              description={f.text({
                en: `Invitations show here until they're accepted. After ${content.invite.expiresInDays} days one expires, and you can send it again.`,
                ko: `보낸 초대는 수락될 때까지 여기에 보여요. ${content.invite.expiresInDays}일이 지나면 만료되고, 다시 보낼 수 있어요.`,
              })}
              action={undefined}
            />
          ) : (
            <PendingInvites
              label={labels.invites}
              invites={status === "loading" ? [] : invites}
              roles={roles}
              now={now}
              manage={can.invite}
              busy={busyInvite}
              onResend={resend}
              onRevoke={revoke}
              loading={status === "loading"}
              loadingLabel={f.text({ en: "Loading invitations", ko: "초대를 불러오고 있어요" })}
            />
          )}
        </TabsPanel>
        {permissions?.length ? (
          <TabsPanel value="roles">
            <RoleTable roles={roles} permissions={permissions} />
          </TabsPanel>
        ) : null}
      </Tabs>
      <span role="status" className="sr-only">
        {status === "loading" ? loadingLabel : narrowed && status === "ready" ? f.count(matched.length, entity) : ""}
      </span>
      {can.invite && (
        <InviteDialog
          open={inviting}
          onOpenChange={setInviting}
          entity={entity}
          roles={roles}
          defaultRole={content.invite.defaultRole}
          expiresInDays={content.invite.expiresInDays}
          seats={content.seats && { used, limit: content.seats.limit }}
          onManageSeats={onManageSeats}
          invite={invite}
          onInvited={invited}
        />
      )}
      <RemoveMember target={removing} onClose={() => setRemoving(null)} place={entity.place} remove={remove} />
    </PageShell>
  );
}
