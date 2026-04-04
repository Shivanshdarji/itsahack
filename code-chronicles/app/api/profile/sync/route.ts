import { NextResponse } from 'next/server';
import { supabase } from '@/lib/supabase';

export async function POST(request: Request) {
    try {
        const authHeader = request.headers.get('Authorization');
        if (!authHeader?.startsWith('Bearer ')) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const token = authHeader.split(' ')[1];
        const { data: { user } } = await supabase.auth.getUser(token);
        if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

        const body = await request.json();
        const { email, username } = body;

        // Fetch existing using maybeSingle
        const { data: existing } = await supabase.from('profiles').select('id, username').eq('id', user.id).maybeSingle();

        if (existing) {
             // If profile exists, just conditionally update email but leave custom username alone
             const { data, error } = await supabase.from('profiles').update({ email }).eq('id', user.id).select().single();
             if (error) throw error;
             return NextResponse.json({ data });
        } else {
             // If profile doesn't exist, insert both email and the default username
             const { data, error } = await supabase.from('profiles').insert({
                 id: user.id,
                 email,
                 username
             }).select().single();
             if (error) throw error;
             return NextResponse.json({ data });
        }
    } catch (e: any) {
         return NextResponse.json({ error: e.message }, { status: 500 });
    }
}
