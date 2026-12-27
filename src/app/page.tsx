import { getTranslations } from "next-intl/server";

export default async function Home() {
  const t = await getTranslations("common");

  return (
    <main className="flex min-h-screen flex-col items-center justify-center p-8">
      <p className="text-lg">{t("preferences")}</p>
    </main>
  );
}
