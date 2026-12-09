export const accessibleLinkName = (
  label: string,
  destination?: string,
  suffix?: string | null,
): string | undefined => {
  if (!destination) return undefined;
  if (label.toLowerCase().includes(destination.toLowerCase())) return undefined;
  const name = `${label}: ${destination}`;
  return suffix ? `${name} (${suffix})` : name;
};
