export default function AuthLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <div className="flex min-h-screen w-full flex-1 flex-col items-center justify-center bg-surface px-4 py-8 sm:px-6">
      {children}
    </div>
  );
}
