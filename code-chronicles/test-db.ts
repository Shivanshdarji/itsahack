import { createClient } from '@supabase/supabase-js';

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const supabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || '';

const supabase = createClient(supabaseUrl, supabaseKey);

async function testUpdate() {
   // Let's just try to update ANY profile with a raw SQL query from the client side just to see what the DB says
   console.log("Testing raw DB update to see if RLS or Schema is the issue...");
   
   // 1. Try to fetch first
   const { data, error: fetchError } = await supabase.from('profiles').select('*').limit(1);
   if (fetchError) {
      console.log("Error fetching profile:", fetchError);
      return;
   }
   
   if (!data || data.length === 0) {
       console.log("No profiles found to test with.");
       return;
   }
   
   console.log("Found profile:", data[0]);

   // 2. Try to update
   const { error: updateError } = await supabase
       .from('profiles')
       .update({ username: 'test_name_update' })
       .eq('id', data[0].id);
       
   if (updateError) {
       console.log("Update Error:", updateError);
   } else {
       console.log("Update successful");
   }
}

testUpdate();
