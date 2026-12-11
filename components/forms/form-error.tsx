
interface FormErrorProps {
    message?: string;
  }
  
  export function FormError({ message }: FormErrorProps) {
    if (!message) {
      return null;
    }
  
    return (
      <p
        role="alert"
        aria-live="polite"
        className="text-sm font-medium text-destructive"
      >
        {message}
      </p>
    );
  }
  