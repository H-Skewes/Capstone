import { Badge, HStack, Text } from "@chakra-ui/react";

const PRIORITY_COLOR: Record<string, string> = {
  critical: "risk.critical",
  high: "risk.high",
  medium: "risk.medium",
  low: "inkSubtle",
};

export function PriorityLabel({ value }: { value: string | null | undefined }) {
  const color = PRIORITY_COLOR[(value ?? "").toLowerCase()] ?? "inkSubtle";
  const bars = { critical: 4, high: 3, medium: 2, low: 1 }[(value ?? "").toLowerCase()] ?? 0;
  return (
    <HStack gap="1.5" color={color}>
      <HStack gap="2px" align="end" h="10px">
        {[1, 2, 3, 4].map((n) => (
          <span
            key={n}
            style={{
              width: 3,
              height: 2 + n * 2,
              borderRadius: 1,
              background: n <= bars ? "currentColor" : "#dde1e6",
            }}
          />
        ))}
      </HStack>
      <Text as="span" fontSize="sm" color={color} fontWeight="500">
        {value ?? "—"}
      </Text>
    </HStack>
  );
}

export function StatusBadge({ value }: { value: string | null | undefined }) {
  const open = (value ?? "Open").toLowerCase() === "open";
  return (
    <Badge colorPalette={open ? "blue" : "gray"} variant={open ? "subtle" : "outline"} size="sm">
      {value ?? "Open"}
    </Badge>
  );
}

const REVIEW_PALETTE: Record<string, string> = {
  "not started": "gray",
  "in review": "blue",
  escalated: "purple",
  completed: "green",
};

export function ReviewBadge({ value }: { value: string | null | undefined }) {
  return (
    <Badge colorPalette={REVIEW_PALETTE[(value ?? "").toLowerCase()] ?? "gray"} variant="outline" size="sm">
      {value ?? "Not started"}
    </Badge>
  );
}
