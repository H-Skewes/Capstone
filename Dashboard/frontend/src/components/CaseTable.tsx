import { Box, Table, Text } from "@chakra-ui/react";
import { useNavigate } from "react-router";
import type { CaseSummary } from "../types/case";
import { formatShortDate, timeAgo } from "../utils/format";
import { ClassificationBadge, RiskScore } from "./Riskbadge";
import { PriorityLabel, ReviewBadge } from "./TicketBadges";

interface CaseTableProps {
  cases: CaseSummary[];
  showAge?: boolean;
}

/** Table of cases*/
export default function CaseTable({ cases, showAge = true }: CaseTableProps) {
  const navigate = useNavigate();

  return (
    <Table.ScrollArea>
      <Table.Root size="sm" interactive>
        <Table.Header>
          <Table.Row bg="#fafbfc">
            <Table.ColumnHeader w="80px" color="inkMuted" fontWeight="500">Ticket</Table.ColumnHeader>
            <Table.ColumnHeader color="inkMuted" fontWeight="500">Email</Table.ColumnHeader>
            <Table.ColumnHeader w="110px" color="inkMuted" fontWeight="500">Priority</Table.ColumnHeader>
            <Table.ColumnHeader w="70px" color="inkMuted" fontWeight="500">Risk</Table.ColumnHeader>
            <Table.ColumnHeader w="110px" color="inkMuted" fontWeight="500">AI verdict</Table.ColumnHeader>
            <Table.ColumnHeader w="110px" color="inkMuted" fontWeight="500">Review</Table.ColumnHeader>
            <Table.ColumnHeader w="120px" color="inkMuted" fontWeight="500">Reported</Table.ColumnHeader>
          </Table.Row>
        </Table.Header>
        <Table.Body>
          {cases.map((c) => (
            <Table.Row
              key={c.ticket_id}
              cursor="pointer"
              onClick={() => navigate(`/cases/${c.ticket_id}`)}
              onKeyDown={(e) => e.key === "Enter" && navigate(`/cases/${c.ticket_id}`)}
              tabIndex={0}
              _focusVisible={{ outline: "2px solid", outlineColor: "brand.500", outlineOffset: "-2px" }}
            >
              <Table.Cell fontFamily="mono" fontSize="sm" color="inkMuted">
                #{c.ticket_id}
              </Table.Cell>
              <Table.Cell maxW="0">
                <Text fontSize="sm" fontWeight="500" truncate>
                  {c.subject || "(no subject)"}
                </Text>
                <Text fontSize="xs" color="inkSubtle" truncate>
                  {c.sender}
                </Text>
              </Table.Cell>
              <Table.Cell>
                <PriorityLabel value={c.ticket_priority} />
              </Table.Cell>
              <Table.Cell>
                <RiskScore score={c.risk_score} />
              </Table.Cell>
              <Table.Cell>
                <ClassificationBadge value={c.classification} />
              </Table.Cell>
              <Table.Cell>
                <ReviewBadge value={c.review_process} />
              </Table.Cell>
              <Table.Cell>
                <Box fontSize="xs">
                  <Text color="ink">{formatShortDate(c.date_time)}</Text>
                  {showAge && <Text color="inkSubtle">{timeAgo(c.date_time)}</Text>}
                </Box>
              </Table.Cell>
            </Table.Row>
          ))}
        </Table.Body>
      </Table.Root>
    </Table.ScrollArea>
  );
}
