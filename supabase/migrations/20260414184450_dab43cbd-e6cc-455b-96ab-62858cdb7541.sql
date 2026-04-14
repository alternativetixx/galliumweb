
-- Drop the overly permissive policies
DROP POLICY "Anyone can insert views" ON public.page_views;
DROP POLICY "Anyone can update views" ON public.page_views;

-- Recreate with tighter rules - use a security definer function for upsert
CREATE OR REPLACE FUNCTION public.increment_page_view(p_path TEXT)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.page_views (page_path, view_count, view_date)
  VALUES (p_path, 1, CURRENT_DATE)
  ON CONFLICT (page_path, view_date)
  DO UPDATE SET view_count = page_views.view_count + 1;
END;
$$;
