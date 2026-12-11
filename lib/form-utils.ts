
import type {
    FieldErrors,
    FieldValues,
  } from "react-hook-form";
  
  // ------------------------------------------------------
  // TYPE GUARD
  // ------------------------------------------------------
  
  function hasErrorMessage(
    value: unknown
  ): value is { message: string } {
    return (
      typeof value === "object" &&
      value !== null &&
      "message" in value &&
      typeof value.message === "string"
    );
  }
  
  // ------------------------------------------------------
  // FLATTEN NESTED FORM ERRORS
  // ------------------------------------------------------
  
  export function flattenFormErrors<
    TFieldValues extends FieldValues
  >(
    errors: FieldErrors<TFieldValues>
  ): string[] {
    const messages: string[] = [];
  
    const walk = (value: unknown): void => {
      if (!value || typeof value !== "object") {
        return;
      }
  
      if (hasErrorMessage(value)) {
        const message = value.message.trim();
  
        if (message.length > 0) {
          messages.push(message);
        }
  
        return;
      }
  
      Object.values(value).forEach(walk);
    };
  
    walk(errors);
  
    return [...new Set(messages)];
  }
  