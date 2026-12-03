import { useState, type FormEvent } from "react";
import { Box, Button, Flex, Grid, Heading, HStack, Input, Stack, Text } from "@chakra-ui/react";
import { Link, useNavigate, useParams } from "react-router";
import Panel, { Field } from "../components/Panel";
import EmailPreview from "../components/EmailPreview";
import AnalysisPanel, { ContextSignals } from "../components/AnalysisPanel";
import CaseTable from "../components/CaseTable";
import { PriorityLabel, ReviewBadge, StatusBadge } from "../components/TicketBadges";
import { Empty, ErrorMessage, Loading } from "../components/StateMessages";
import { useAsync } from "../hooks/useAsync";
import { getCase, listCases } from "../services/cases";
import { ApiError } from "../services/api";
import type { CaseDetail } from "../types/case";
import { formatLongDate, timeAgo } from "../utils/format";

function Breadcrumb({ ticketId }: { ticketId?: number }) {
  return (
    <HStack gap="1.5" fontSize="sm" color="inkSubtle">
      <Link to="/">
        <Text as="span" _hover={{ color: "brand.700", textDecoration: "underline" }}>
          Home
        </Text>
      </Link>
      <Text as="span">/</Text>
      {ticketId ? (
        <>
          <Link to="/cases">
            <Text as="span" _hover={{ color: "brand.700", textDecoration: "underline" }}>
              Cases
            </Text>
          </Link>
          <Text as="span">/</Text>
          <Text as="span" color="ink" fontFamily="mono">
            #{ticketId}
          </Text>
        </>
      ) : (
        <Text as="span" color="ink">
          Cases
        </Text>
      )}
    </HStack>
  );
}

function CaseIndex() {
  const navigate = useNavigate();
  const [ticket, setTicket] = useState("");
  const all = useAsync(() => listCases("all"), []);

  const submit = (e: FormEvent) => {
    e.preventDefault();
    const id = ticket.replace(/\D/g, "");
    if (id) navigate(`/cases/${id}`);
  };

  return (
    <Stack gap="5">
      <Breadcrumb />
      <Flex justify="space-between" align="end" wrap="wrap" gap="4">
        <Box>
          <Heading as="h1" fontSize="xl" fontWeight="600">
            Case Details
          </Heading>
          <Text fontSize="sm" color="inkMuted">
            Open a case by ticket number, or choose one below.
          </Text>
        </Box>
        <form onSubmit={submit}>
          <HStack gap="2">
            <Input
              size="sm"
              w="180px"
              bg="panel"
              placeholder="Ticket # e.g. 1047"
              value={ticket}
              onChange={(e) => setTicket(e.target.value)}
              aria-label="Ticket number"
              inputMode="numeric"
            />
            <Button size="sm" type="submit" colorPalette="brand">
              Open case
            </Button>
          </HStack>
        </form>
      </Flex>

      <Panel title="All cases" meta={all.data?.length} flush>
        {all.loading && <Loading />}
        {all.error && (
          <Box p="4">
            <ErrorMessage error={all.error} onRetry={all.reload} />
          </Box>
        )}
        {all.data && !all.loading && (all.data.length ? <CaseTable cases={all.data} /> : <Empty>No cases yet.</Empty>)}
      </Panel>
    </Stack>
  );
}

function TicketRecord({ data }: { data: CaseDetail }) {
  return (
    <Panel title="Ticket record" meta="Dashboard_Main">
      <Grid templateColumns={{ base: "1fr 1fr", md: "repeat(3, 1fr)" }} gap="4">
        <Field label="Ticket ID">
          <Text fontFamily="mono">{data.ticket_id}</Text>
        </Field>
        <Field label="Date / time">{formatLongDate(data.date_time)}</Field>
        <Field label="Status">
          <StatusBadge value={data.ticket_status} />
        </Field>
        <Field label="Priority">
          <PriorityLabel value={data.ticket_priority} />
        </Field>
        <Field label="Review process">
          <ReviewBadge value={data.review_process} />
        </Field>
        <Field label="Assigned analyst">
          {data.assigned_user_id ? (
            <Text fontFamily="mono">User {data.assigned_user_id}</Text>
          ) : (
            <Text color="inkSubtle">Unassigned</Text>
          )}
        </Field>
      </Grid>
    </Panel>
  );
}

function Notes({ data }: { data: CaseDetail }) {
  return (
    <Panel title="Analyst notes" meta={data.notes.length || undefined}>
      {data.notes.length === 0 ? (
        <Text fontSize="sm" color="inkSubtle">
          No notes on this ticket.
        </Text>
      ) : (
        <Stack gap="3">
          {data.notes.map((note, i) => (
            <Box key={i} borderLeftWidth="2px" borderColor="line" pl="3">
              <Text fontSize="sm">{note.text}</Text>
              <Text fontSize="xs" color="inkSubtle" fontFamily="mono" mt="0.5">
                {note.user_id ? `User ${note.user_id}` : "Unknown user"}
              </Text>
            </Box>
          ))}
        </Stack>
      )}
    </Panel>
  );
}

function RawRecord({ data }: { data: CaseDetail }) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const json = JSON.stringify(data, null, 2);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(json);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // clipboard can be blocked; the JSON is still visible to select
    }
  };

  return (
    <Panel
      title="Full record"
      meta="JSON"
      actions={
        <HStack gap="2">
          {open && (
            <Button size="xs" variant="ghost" onClick={copy}>
              {copied ? "Copied" : "Copy"}
            </Button>
          )}
          <Button size="xs" variant="outline" onClick={() => setOpen((o) => !o)}>
            {open ? "Hide" : "Show"}
          </Button>
        </HStack>
      }
    >
      {open ? (
        <Box as="pre" fontFamily="mono" fontSize="xs" bg="#fafbfc" borderWidth="1px" borderColor="line" rounded="md" p="3" overflow="auto" maxH="480px">
          {json}
        </Box>
      ) : (
        <Text fontSize="sm" color="inkSubtle">
          The complete case as returned by the API, including every database field and the raw AI response.
        </Text>
      )}
    </Panel>
  );
}

function CaseView({ ticketId }: { ticketId: number }) {
  const { data, error, loading, reload } = useAsync(() => getCase(ticketId), [ticketId]);

  if (loading) return <Loading label={`Loading case #${ticketId}…`} />;
  if (error) {
    return (
      <Stack gap="4">
        <Breadcrumb ticketId={ticketId} />
        {error instanceof ApiError && error.status === 404 ? (
          <Panel title="Case not found">
            <Text fontSize="sm" color="inkMuted">
              There is no case with ticket #{ticketId}.{" "}
              <Link to="/cases">
                <Text as="span" color="brand.700" textDecoration="underline">
                  Browse all cases
                </Text>
              </Link>
            </Text>
          </Panel>
        ) : (
          <ErrorMessage error={error} onRetry={reload} />
        )}
      </Stack>
    );
  }
  if (!data) return null;

  return (
    <Stack gap="5">
      <Breadcrumb ticketId={ticketId} />

      <Flex justify="space-between" align="start" gap="4" wrap="wrap">
        <Box minW="0" flex="1">
          <HStack gap="2" mb="1" wrap="wrap">
            <Text fontFamily="mono" fontSize="sm" color="inkMuted">
              Case #{data.ticket_id}
            </Text>
            <StatusBadge value={data.ticket_status} />
            <ReviewBadge value={data.review_process} />
          </HStack>
          <Heading as="h1" fontSize="xl" fontWeight="600" lineHeight="1.3">
            {data.email.subject || "(no subject)"}
          </Heading>
          <Text fontSize="sm" color="inkMuted" mt="1">
            Reported by inbox pipeline {timeAgo(data.date_time)} · from{" "}
            <Text as="span" fontFamily="mono">
              {data.email.sender}
            </Text>
          </Text>
        </Box>
      </Flex>

      <Grid templateColumns={{ base: "1fr", xl: "minmax(0, 3fr) minmax(340px, 2fr)" }} gap="5" alignItems="start">
        <Stack gap="5" minW="0">
          <TicketRecord data={data} />
          <Panel title="Reported email" meta="EventHandler">
            <EmailPreview email={data.email} />
          </Panel>
          <RawRecord data={data} />
        </Stack>
        <Stack gap="5" minW="0">
          <AnalysisPanel analysis={data.ai_analysis} />
          <ContextSignals context={data.context} attachments={data.email.attachments.length} />
          <Notes data={data} />
        </Stack>
      </Grid>
    </Stack>
  );
}

export default function CaseDetails() {
  const { ticketId } = useParams();
  const id = Number(ticketId);

  if (!ticketId) return <CaseIndex />;
  if (!Number.isInteger(id) || id <= 0) {
    return (
      <Stack gap="4">
        <Breadcrumb />
        <Empty>"{ticketId}" is not a valid ticket number.</Empty>
      </Stack>
    );
  }
  return <CaseView key={id} ticketId={id} />;
}
