import { Box, HStack, Text } from "@chakra-ui/react";
import { Link } from "react-router";
import type { CaseSummary } from "../types/case";
import { formatShortDate } from "../utils/format";
import { ClassificationBadge, RiskScore } from "./Riskbadge";

/** Scrollable list of previous cases on the home page*/
export default function CaseCatalogue({ cases }: { cases: CaseSummary[] }) {
  return (
    <Box as="ul" listStyleType="none" m="0" p="0">
      {cases.map((c) => (
        <Box as="li" key={c.ticket_id} borderBottomWidth="1px" borderColor="line" _last={{ borderBottomWidth: 0 }}>
          <Link to={`/cases/${c.ticket_id}`}>
            <Box px="4" py="3" _hover={{ bg: "#f7f8fa" }} _focusVisible={{ bg: "brand.50" }}>
              <HStack justify="space-between" mb="1">
                <Text fontFamily="mono" fontSize="xs" color="inkMuted">
                  #{c.ticket_id}
                </Text>
                <Text fontSize="xs" color="inkSubtle">
                  {formatShortDate(c.date_time)}
                </Text>
              </HStack>
              <Text fontSize="sm" fontWeight="500" lineClamp={2} mb="0.5">
                {c.subject || "(no subject)"}
              </Text>
              <Text fontSize="xs" color="inkSubtle" truncate mb="2">
                {c.sender}
              </Text>
              <HStack justify="space-between">
                <ClassificationBadge value={c.classification} />
                <RiskScore score={c.risk_score} />
              </HStack>
            </Box>
          </Link>
        </Box>
      ))}
    </Box>
  );
}
