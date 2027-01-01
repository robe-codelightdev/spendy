type FormMessageProps = {
  message: string | null | undefined;
};

export function FormMessage({ message }: FormMessageProps) {
  if (!message) {
    return null;
  }

  return (
    <p
      role="alert"
      className="rounded-md border border-error/40 bg-error-container px-4 py-3 text-sm text-on-error-container"
    >
      {message}
    </p>
  );
}
