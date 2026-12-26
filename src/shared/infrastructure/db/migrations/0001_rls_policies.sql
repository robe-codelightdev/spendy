ALTER TABLE "categories" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "currencies" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "expenses" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "monthly_budgets" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "payment_methods" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "profiles" ENABLE ROW LEVEL SECURITY;--> statement-breakpoint
CREATE POLICY "categories_select_own" ON "categories" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("categories"."user_id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "categories_insert_own" ON "categories" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("categories"."user_id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "categories_update_own" ON "categories" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("categories"."user_id" = (select auth.uid())) WITH CHECK ("categories"."user_id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "currencies_select_authenticated" ON "currencies" AS PERMISSIVE FOR SELECT TO "authenticated" USING (true);--> statement-breakpoint
CREATE POLICY "expenses_select_own" ON "expenses" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("expenses"."user_id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "expenses_insert_own" ON "expenses" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("expenses"."user_id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "expenses_update_own" ON "expenses" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("expenses"."user_id" = (select auth.uid())) WITH CHECK ("expenses"."user_id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "monthly_budgets_select_own" ON "monthly_budgets" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("monthly_budgets"."user_id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "monthly_budgets_insert_own" ON "monthly_budgets" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("monthly_budgets"."user_id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "monthly_budgets_update_own" ON "monthly_budgets" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("monthly_budgets"."user_id" = (select auth.uid())) WITH CHECK ("monthly_budgets"."user_id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "payment_methods_select_own" ON "payment_methods" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("payment_methods"."user_id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "payment_methods_insert_own" ON "payment_methods" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("payment_methods"."user_id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "payment_methods_update_own" ON "payment_methods" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("payment_methods"."user_id" = (select auth.uid())) WITH CHECK ("payment_methods"."user_id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "profiles_select_own" ON "profiles" AS PERMISSIVE FOR SELECT TO "authenticated" USING ("profiles"."id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "profiles_insert_own" ON "profiles" AS PERMISSIVE FOR INSERT TO "authenticated" WITH CHECK ("profiles"."id" = (select auth.uid()));--> statement-breakpoint
CREATE POLICY "profiles_update_own" ON "profiles" AS PERMISSIVE FOR UPDATE TO "authenticated" USING ("profiles"."id" = (select auth.uid())) WITH CHECK ("profiles"."id" = (select auth.uid()));