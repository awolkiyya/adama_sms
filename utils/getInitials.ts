
export function getInitials(name?: string | null): string {
    if (!name?.trim()) {
      return "U";
    }
  
    return name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join("");
  }
  