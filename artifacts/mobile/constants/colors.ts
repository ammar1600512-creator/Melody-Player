/**
 * Semantic design tokens for the mobile app.
 *
 * These tokens mirror the naming conventions used in web artifacts (index.css)
 * so that multi-artifact projects share a cohesive visual identity.
 *
 * Replace the placeholder values below with values that match the project's
 * brand. If a sibling web artifact exists, read its index.css and convert the
 * HSL values to hex so both artifacts use the same palette.
 *
 * To add dark mode, add a `dark` key with the same token names.
 * The useColors() hook will automatically pick it up.
 */

const colors = {
  light: {
    text: '#17130f',
    tint: '#dd6b36',
    background: '#f5f0e8',
    foreground: '#17130f',
    card: '#fffaf3',
    cardForeground: '#17130f',
    primary: '#dd6b36',
    primaryForeground: '#fffaf3',
    secondary: '#e9dfd1',
    secondaryForeground: '#30241d',
    muted: '#ebe3d8',
    mutedForeground: '#827468',
    accent: '#f4d5bd',
    accentForeground: '#6a321b',
    destructive: '#bd4b40',
    destructiveForeground: '#fffaf3',
    border: '#ded2c3',
    input: '#ded2c3',
  },
  dark: {
    text: '#f7f0e7',
    tint: '#f08a50',
    background: '#171512',
    foreground: '#f7f0e7',
    card: '#211e1a',
    cardForeground: '#f7f0e7',
    primary: '#f08a50',
    primaryForeground: '#21140d',
    secondary: '#2b2722',
    secondaryForeground: '#f7f0e7',
    muted: '#28241f',
    mutedForeground: '#a69a8c',
    accent: '#3a2820',
    accentForeground: '#ffb17f',
    destructive: '#e5766a',
    destructiveForeground: '#1b1311',
    border: '#39332c',
    input: '#39332c',
  },
  radius: 16,
};

export default colors;
