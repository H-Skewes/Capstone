import { Badge, Box, HStack, Text } from "@chakra-ui/react";
import { riskLevel } from "../utils/format";
import type { Classification } from "../types/case";

const CLASSIFICATION_PALETTE: Record<string, string> = {
  phishing: "red",
  suspicious: "orange",
  legitimate: "green",
};

export function ClassificationBadge({ value }: { value: Classification | null | undefined }) {
  if (!value) {
    return (
      <Badge colorPalette="gray" variant="outline" size="sm">
        Not analyzed
      </Badge>
    );
  }
  return (
    <Badge colorPalette={CLASSIFICATION_PALETTE[value.toLowerCase()] ?? "gray"} variant="subtle" size="sm">
      {value}
    </Badge>
  );
}

/** Compact score for tables */
export function RiskScore({ score }: { score: number | null | undefined }) {
  const level = riskLevel(score);
  return (
    <HStack gap="1.5">
      <Box w="8px" h="8px" rounded="2px" bg={`risk.${level}`} flexShrink={0} />
      <Text fontFamily="mono" fontSize="sm" fontWeight="500" color={level === "unknown" ? "inkSubtle" : "ink"}>
        {score ?? "—"}
      </Text>
    </HStack>
  );
}

/** Horizontal meter used on the case details page */
export function RiskMeter({ score }: { score: number | null | undefined }) {
  const level = riskLevel(score);
  return (
    <Box>
      <Box h="6px" bg="gray.100" rounded="full" overflow="hidden">
        <Box h="full" w={`${score ?? 0}%`} bg={`risk.${level}`} />
      </Box>
      <HStack justify="space-between" mt="1" fontSize="2xs" color="inkSubtle" fontFamily="mono">
        <Text>0</Text>
        <Text>35</Text>
        <Text>65</Text>
        <Text>85</Text>
        <Text>100</Text>
      </HStack>
    </Box>
  );
}

export const RISK_LABEL: Record<ReturnType<typeof riskLevel>, string> = {
  critical: "Critical risk",
  high: "High risk",
  medium: "Medium risk",
  low: "Low risk",
  unknown: "No score",
};
