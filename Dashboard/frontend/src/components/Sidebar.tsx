import { Box, Stack, Text } from "@chakra-ui/react";
import { NavLink, useLocation } from "react-router";
import type { ReactNode } from "react";

const HomeIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
    <path d="M2.5 7 8 2.5 13.5 7v6.5h-3.5V10H6v3.5H2.5z" strokeLinejoin="round" />
  </svg>
);

const CaseIcon = () => (
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
    <rect x="2.5" y="2.5" width="11" height="11" rx="1.5" />
    <path d="M5 6h6M5 8.5h6M5 11h3.5" strokeLinecap="round" />
  </svg>
);

interface NavItemProps {
  to: string;
  label: string;
  icon: ReactNode;
  active: boolean;
}

function NavItem({ to, label, icon, active }: NavItemProps) {
  return (
    <NavLink to={to}>
      <Box
        display="flex"
        alignItems="center"
        gap="2.5"
        px="3"
        py="2"
        rounded="md"
        fontSize="sm"
        fontWeight={active ? "600" : "500"}
        color={active ? "brand.700" : "inkMuted"}
        bg={active ? "brand.50" : "transparent"}
        borderLeftWidth="3px"
        borderColor={active ? "brand.600" : "transparent"}
        _hover={{ bg: active ? "brand.50" : "gray.100", color: active ? "brand.700" : "ink" }}
      >
        {icon}
        {label}
      </Box>
    </NavLink>
  );
}

export default function Sidebar() {
  const { pathname } = useLocation();

  return (
    <Box
      as="nav"
      w="208px"
      flexShrink={0}
      bg="#fafbfc"
      borderRightWidth="1px"
      borderColor="line"
      minH="calc(100vh - 56px)"
      px="3"
      py="4"
      display={{ base: "none", md: "block" }}
    >
      <Text fontSize="xs" fontWeight="600" color="inkSubtle" textTransform="uppercase" letterSpacing="0.06em" px="3" mb="2">
        Navigation
      </Text>
      <Stack gap="1">
        <NavItem to="/" label="Home" icon={<HomeIcon />} active={pathname === "/"} />
        <NavItem to="/cases" label="Case Details" icon={<CaseIcon />} active={pathname.startsWith("/cases")} />
      </Stack>
    </Box>
  );
}
