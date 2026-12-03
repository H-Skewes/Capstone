import { useEffect, useState } from "react";
import { Box, Button, Flex, Grid, Heading, HStack, Input, Text } from "@chakra-ui/react";
import Panel from "../components/Panel";
import CaseTable from "../components/CaseTable";
import CaseCatalogue from "../components/CaseCatalogue";
import { Empty, ErrorMessage, Loading } from "../components/StateMessages";
import { useAsync } from "../hooks/useAsync";
import { getQueue, listCases } from "../services/cases";

const QUEUE_POLL_MS = 30_000;

function useDebounced<T>(value: T, ms = 250): T {
  const [debounced, setDebounced] = useState(value);
  useEffect(() => {
    const id = setTimeout(() => setDebounced(value), ms);
    return () => clearTimeout(id);
  }, [value, ms]);
  return debounced;
}

function SummaryItem({ label, value, color }: { label: string; value: number | string; color?: string }) {
  return (
    <Box>
      <Text fontSize="xs" color="inkSubtle">
        {label}
      </Text>
      <Text fontSize="lg" fontWeight="600" fontFamily="mono" color={color ?? "ink"} lineHeight="1.2">
        {value}
      </Text>
    </Box>
  );
}

export default function Dashboard() {
  const [search, setSearch] = useState("");
  const debouncedSearch = useDebounced(search);

  const queue = useAsync(getQueue, [], QUEUE_POLL_MS);
  const history = useAsync(() => listCases("closed", debouncedSearch), [debouncedSearch]);

  const queueRows = queue.data ?? [];
  const critical = queueRows.filter((c) => c.ticket_priority.toLowerCase() === "critical").length;
  const unassigned = queueRows.filter((c) => (c.review_process ?? "").toLowerCase() === "not started").length;
  const scored = queueRows.filter((c) => c.risk_score !== null);
  const avgRisk = scored.length
    ? Math.round(scored.reduce((sum, c) => sum + (c.risk_score ?? 0), 0) / scored.length)
    : "—";

  return (
    <Flex direction="column" gap="5" h={{ lg: "calc(100vh - 56px - 40px)" }}>
      <Flex justify="space-between" align="end" wrap="wrap" gap="4">
        <Box>
          <Heading as="h1" fontSize="xl" fontWeight="600">
            Home
          </Heading>
          <Text fontSize="sm" color="inkMuted">
            Reported emails waiting for review, and the cases already closed.
          </Text>
        </Box>
        <HStack gap="8" bg="panel" borderWidth="1px" borderColor="line" rounded="md" px="5" py="2.5">
          <SummaryItem label="In queue" value={queueRows.length} />
          <SummaryItem label="Critical" value={critical} color={critical ? "risk.critical" : undefined} />
          <SummaryItem label="Not started" value={unassigned} />
          <SummaryItem label="Avg. risk" value={avgRisk} />
        </HStack>
      </Flex>

      <Grid templateColumns={{ base: "1fr", lg: "minmax(300px, 2fr) 5fr" }} gap="5" flex="1" minH="0">
        <Panel
          title="Previous cases"
          meta={history.data ? history.data.length : undefined}
          flush
          maxH={{ base: "520px", lg: "none" }}
        >
          <Box px="4" py="3" borderBottomWidth="1px" borderColor="line">
            <Input
              size="sm"
              placeholder="Search ticket, subject or sender"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              aria-label="Search previous cases"
            />
          </Box>
          <Box flex="1" overflowY="auto" minH="0">
            {history.loading && <Loading />}
            {history.error && (
              <Box p="4">
                <ErrorMessage error={history.error} onRetry={history.reload} />
              </Box>
            )}
            {history.data && !history.loading && history.data.length === 0 && (
              <Empty>{search ? "No closed cases match your search." : "No closed cases yet."}</Empty>
            )}
            {history.data && !history.loading && <CaseCatalogue cases={history.data} />}
          </Box>
        </Panel>

        <Panel
          title="Queue"
          meta={queue.data ? `${queue.data.length} open` : undefined}
          flush
          actions={
            <HStack gap="3">
              <Text fontSize="xs" color="inkSubtle" display={{ base: "none", md: "block" }}>
                Refreshes every 30s
              </Text>
              <Button size="xs" variant="outline" onClick={queue.reload}>
                Refresh
              </Button>
            </HStack>
          }
        >
          <Box flex="1" overflowY="auto" minH="0">
            {queue.loading && <Loading label="Loading queue…" />}
            {queue.error && (
              <Box p="4">
                <ErrorMessage error={queue.error} onRetry={queue.reload} />
              </Box>
            )}
            {queue.data && !queue.loading && queue.data.length === 0 && <Empty>The queue is clear.</Empty>}
            {queue.data && !queue.loading && queue.data.length > 0 && <CaseTable cases={queue.data} />}
          </Box>
        </Panel>
      </Grid>
    </Flex>
  );
}
