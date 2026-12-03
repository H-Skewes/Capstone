import { Box, Flex, HStack, Separator, Stack, Text } from "@chakra-ui/react";
import type { AIAnalysis, ContextFlags, Indicator } from "../types/case";
import { formatLongDate, riskLevel } from "../utils/format";
import Panel from "./Panel";
import { ClassificationBadge, RISK_LABEL, RiskMeter } from "./Riskbadge";
import { Empty } from "./StateMessages";

const SEVERITY_ORDER: Record<string, number> = { high: 0, medium: 1, low: 2 };
const SEVERITY_COLOR: Record<string, string> = { high: "risk.critical", medium: "risk.medium", low: "inkSubtle" };

function IndicatorRow({ indicator }: { indicator: Indicator }) {
  const severity = (indicator.severity ?? "").toLowerCase();
  return (
    <Flex gap="3" py="2.5" borderBottomWidth="1px" borderColor="line" _last={{ borderBottomWidth: 0 }}>
      <Box w="3px" alignSelf="stretch" rounded="full" bg={SEVERITY_COLOR[severity] ?? "line"} flexShrink={0} />
      <Box flex="1" minW="0">
        <HStack justify="space-between" gap="2">
          <Text fontSize="sm" fontWeight="500">
            {indicator.name}
          </Text>
          {severity && (
            <Text fontSize="2xs" textTransform="uppercase" letterSpacing="0.05em" color={SEVERITY_COLOR[severity] ?? "inkSubtle"} fontWeight="600">
              {severity}
            </Text>
          )}
        </HStack>
        {indicator.detail && (
          <Text fontSize="sm" color="inkMuted" mt="0.5">
            {indicator.detail}
          </Text>
        )}
      </Box>
    </Flex>
  );
}

function Signal({ label, on, detail }: { label: string; on: boolean; detail?: string }) {
  return (
    <Flex justify="space-between" align="start" gap="3" py="1.5">
      <Box>
        <Text fontSize="sm">{label}</Text>
        {detail && on && (
          <Text fontSize="xs" color="inkSubtle" fontFamily="mono" wordBreak="break-all">
            {detail}
          </Text>
        )}
      </Box>
      <Text fontSize="xs" fontWeight="600" fontFamily="mono" color={on ? "risk.high" : "inkSubtle"} flexShrink={0}>
        {on ? "DETECTED" : "—"}
      </Text>
    </Flex>
  );
}

export function ContextSignals({ context, attachments }: { context: ContextFlags; attachments: number }) {
  return (
    <Panel title="Detected signals" meta="context builder">
      <Stack gap="0" separator={<Separator borderColor="line" />}>
        <Signal label="Urgent language" on={context.urgent_language} />
        <Signal label="Credential request" on={context.credential_request} />
        <Signal label="Contains URLs" on={context.contains_urls} detail={`${context.urls.length} found`} />
        <Signal
          label="IP address URLs"
          on={context.ip_address_urls.length > 0}
          detail={context.ip_address_urls.join(", ")}
        />
        <Signal label="Has attachments" on={attachments > 0} detail={`${attachments} attached`} />
      </Stack>
    </Panel>
  );
}

export default function AnalysisPanel({ analysis }: { analysis: AIAnalysis | null }) {
  if (!analysis) {
    return (
      <Panel title="AI analysis">
        <Empty>
          No response from the Event Hub AI yet. The case can still be reviewed using the email details and signals.
        </Empty>
      </Panel>
    );
  }

  const level = riskLevel(analysis.risk_score);
  const indicators = [...analysis.indicators].sort(
    (a, b) => (SEVERITY_ORDER[a.severity ?? ""] ?? 3) - (SEVERITY_ORDER[b.severity ?? ""] ?? 3),
  );

  return (
    <Panel title="AI analysis" meta={analysis.model ?? undefined}>
      <Stack gap="5">
        <Box>
          <Flex justify="space-between" align="end" mb="2">
            <Box>
              <Text fontSize="xs" color="inkSubtle">
                Risk score
              </Text>
              <HStack gap="2" align="baseline">
                <Text fontSize="3xl" fontWeight="600" fontFamily="mono" lineHeight="1" color={`risk.${level}`}>
                  {analysis.risk_score}
                </Text>
                <Text fontSize="sm" color="inkSubtle">
                  / 100
                </Text>
              </HStack>
            </Box>
            <Stack gap="1" align="end">
              <ClassificationBadge value={analysis.classification} />
              <Text fontSize="xs" color={`risk.${level}`} fontWeight="500">
                {RISK_LABEL[level]}
              </Text>
            </Stack>
          </Flex>
          <RiskMeter score={analysis.risk_score} />
        </Box>

        <Box>
          <Text fontSize="xs" color="inkSubtle" mb="1">
            Reasoning
          </Text>
          <Text fontSize="sm" lineHeight="1.65">
            {analysis.reasoning || "No reasoning was returned."}
          </Text>
        </Box>

        <Box>
          <Text fontSize="xs" color="inkSubtle" mb="1">
            Indicators ({indicators.length})
          </Text>
          {indicators.length === 0 ? (
            <Text fontSize="sm" color="inkMuted">
              None reported.
            </Text>
          ) : (
            indicators.map((indicator, i) => <IndicatorRow key={`${indicator.name}-${i}`} indicator={indicator} />)
          )}
        </Box>

        {analysis.analyzed_at && (
          <Text fontSize="xs" color="inkSubtle">
            Analyzed {formatLongDate(analysis.analyzed_at)}
          </Text>
        )}
      </Stack>
    </Panel>
  );
}
