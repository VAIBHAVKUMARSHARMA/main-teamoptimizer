import { extendTheme } from "@chakra-ui/react";

const pueblo = {
  50:  "#FFF7EC",
  100: "#FFEDD3",
  200: "#FFD6A6",
  300: "#FFB96D",
  400: "#FF9033",
  500: "#FF6F0B",
  600: "#F55301",
  700: "#CB3C03",
  800: "#A1300B",
  900: "#822A0D",
  950: "#461204"
};

const theme = extendTheme({
  colors: {
    pueblo,
    brand: pueblo,
    gray: {
      50: "#F9FAFB",
      100: "#F3F4F6",
      200: "#E5E7EB",
      300: "#D1D5DB",
      400: "#9CA3AF",
      500: "#6B7280",
      600: "#4B5563",
      700: "#374151",
      800: "#1F2937",
      900: "#111827",
    },
    blue: {
      50: "#EFF6FF",
      100: "#DBEAFE",
      200: "#BFDBFE",
      300: "#93C5FD",
      400: "#60A5FA",
      500: "#3B82F6",
      600: "#2563EB",
      700: "#1D4ED8",
      800: "#1E40AF",
      900: "#1E3A8A",
    },
    green: {
      50: "#F0FDF4",
      100: "#DCFCE7",
      200: "#BBF7D0",
      300: "#86EFAC",
      400: "#4ADE80",
      500: "#22C55E",
      600: "#16A34A",
      700: "#15803D",
      800: "#166534",
      900: "#14532D",
    },
    red: {
      50: "#FEF2F2",
      100: "#FEE2E2",
      200: "#FECACA",
      300: "#FCA5A5",
      400: "#F87171",
      500: "#EF4444",
      600: "#DC2626",
      700: "#B91C1C",
      800: "#991B1B",
      900: "#7F1D1D",
    }
  },
  fonts: {
    heading: `'Outfit', -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif`,
    body: `'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Helvetica, Arial, sans-serif`,
  },
  fontSizes: {
    xs: "0.75rem",
    sm: "0.875rem",
    md: "1rem",
    lg: "1.125rem",
    xl: "1.25rem",
    "2xl": "1.5rem",
    "3xl": "1.875rem",
    "4xl": "2.25rem",
    "5xl": "3rem",
    "6xl": "3.75rem",
  },
  fontWeights: {
    normal: 400,
    medium: 500,
    semibold: 600,
    bold: 700,
  },
  lineHeights: {
    normal: "normal",
    none: 1,
    shorter: 1.25,
    short: 1.375,
    base: 1.5,
    tall: 1.625,
    taller: "2",
  },
  space: {
    px: "1px",
    0.5: "0.125rem",
    1: "0.25rem",
    1.5: "0.375rem",
    2: "0.5rem",
    2.5: "0.625rem",
    3: "0.75rem",
    3.5: "0.875rem",
    4: "1rem",
    5: "1.25rem",
    6: "1.5rem",
    7: "1.75rem",
    8: "2rem",
    9: "2.25rem",
    10: "2.5rem",
    12: "3rem",
    14: "3.5rem",
    16: "4rem",
    20: "5rem",
    24: "6rem",
    28: "7rem",
    32: "8rem",
    36: "9rem",
    40: "10rem",
    44: "11rem",
    48: "12rem",
    52: "13rem",
    56: "14rem",
    60: "15rem",
    64: "16rem",
    72: "18rem",
    80: "20rem",
    96: "24rem",
  },
  sizes: {
    max: "max-content",
    min: "min-content",
    full: "100%",
    "3xs": "14rem",
    "2xs": "16rem",
    xs: "20rem",
    sm: "24rem",
    md: "28rem",
    lg: "32rem",
    xl: "36rem",
    "2xl": "42rem",
    "3xl": "48rem",
    "4xl": "56rem",
    "5xl": "64rem",
    "6xl": "72rem",
    "7xl": "80rem",
    "8xl": "90rem",
    container: {
      sm: "640px",
      md: "768px",
      lg: "1024px",
      xl: "1280px",
    },
  },
  radii: {
    none: "0",
    sm: "0.125rem",
    base: "0.25rem",
    md: "0.375rem",
    lg: "0.5rem",
    xl: "0.75rem",
    "2xl": "1rem",
    "3xl": "1.5rem",
    full: "9999px",
  },
  shadows: {
    xs: "0 0 0 1px rgba(0, 0, 0, 0.05)",
    sm: "0 1px 2px 0 rgba(0, 0, 0, 0.05)",
    base: "0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)",
    md: "0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)",
    lg: "0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)",
    xl: "0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)",
    "2xl": "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
    outline: "0 0 0 3px rgba(66, 153, 225, 0.6)",
    inner: "inset 0 2px 4px 0 rgba(0, 0, 0, 0.06)",
    none: "none",
  },
  components: {
    Button: {
      baseStyle: {
        fontWeight: "semibold",
        borderRadius: "lg",
        _focus: {
          boxShadow: "outline",
        },
      },
      variants: {
        solid: {
          bgGradient: "linear(to-r, pueblo.500, pueblo.600)",
          color: "white",
          _hover: {
            bgGradient: "linear(to-r, pueblo.600, pueblo.700)",
            boxShadow: "0 8px 20px -6px rgba(255, 111, 11, 0.6)",
          },
          _active: {
            bgGradient: "linear(to-r, pueblo.700, pueblo.800)",
          },
        },
        outline: {
          border: "2px solid",
          borderColor: "pueblo.500",
          color: "pueblo.500",
          _hover: {
            bg: "pueblo.50",
          },
        },
        ghost: {
          color: "pueblo.700",
          _hover: {
            bg: "pueblo.100",
          },
        },
      },
      sizes: {
        lg: {
          h: "12",
          minW: "12",
          fontSize: "lg",
          px: "6",
        },
        md: {
          h: "10",
          minW: "10",
          fontSize: "md",
          px: "4",
        },
        sm: {
          h: "8",
          minW: "8",
          fontSize: "sm",
          px: "3",
        },
      },
    },
    Card: {
      baseStyle: {
        container: {
          bg: "rgba(255, 255, 255, 0.8)",
          backdropFilter: "blur(12px)",
          borderRadius: "xl",
          boxShadow: "0 10px 40px -10px rgba(0,0,0,0.08)",
          border: "1px solid",
          borderColor: "whiteAlpha.400",
        },
      },
    },
    Input: {
      baseStyle: {
        field: {
          borderRadius: "lg",
          border: "1px solid",
          borderColor: "gray.300",
          _focus: {
            borderColor: "pueblo.500",
            boxShadow: "0 0 0 1px var(--chakra-colors-pueblo-500)",
          },
        },
      },
    },
    Select: {
      baseStyle: {
        field: {
          borderRadius: "lg",
          border: "1px solid",
          borderColor: "gray.300",
          _focus: {
            borderColor: "pueblo.500",
            boxShadow: "0 0 0 1px var(--chakra-colors-pueblo-500)",
          },
        },
      },
    },
    Textarea: {
      baseStyle: {
        borderRadius: "lg",
        border: "1px solid",
        borderColor: "gray.300",
        _focus: {
          borderColor: "pueblo.500",
          boxShadow: "0 0 0 1px var(--chakra-colors-pueblo-500)",
        },
      },
    },
    Table: {
      baseStyle: {
        table: {
          borderCollapse: "separate",
          borderSpacing: 0,
        },
        th: {
          fontWeight: "semibold",
          textTransform: "uppercase",
          fontSize: "xs",
          letterSpacing: "wider",
          color: "gray.600",
          bg: "gray.50",
          borderBottom: "1px solid",
          borderColor: "gray.200",
        },
        td: {
          borderBottom: "1px solid",
          borderColor: "gray.100",
        },
      },
    },
  },
  styles: {
    global: {
      body: {
        bg: "gray.50",
        bgGradient: "linear(to-br, gray.50, pueblo.50)",
        color: "gray.900",
        fontFamily: "body",
        lineHeight: "base",
        minHeight: "100vh",
      },
      "*::placeholder": {
        color: "gray.400",
      },
      "::-webkit-scrollbar": {
        width: "8px",
      },
      "::-webkit-scrollbar-track": {
        background: "transparent",
      },
      "::-webkit-scrollbar-thumb": {
        background: "#CBD5E1",
        borderRadius: "4px",
      },
      "::-webkit-scrollbar-thumb:hover": {
        background: "#94A3B8",
      },
    },
  },
});

export default theme; 