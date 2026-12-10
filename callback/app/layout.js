import { Anek_Latin, Anek_Devanagari } from 'next/font/google';
import './globals.css';

const latin = Anek_Latin({ subsets: ['latin'], axes: ['wdth'], variable: '--latin' });
const deva = Anek_Devanagari({ subsets: ['devanagari'], variable: '--deva', preload: false });

export const metadata = {
  title: 'Callback: resume check and mock interview',
  description: 'See your resume the way a recruiter reads it, fix it, and practise an interview where you can read their mind.',
};
export const viewport = { themeColor: '#D6DFE9' };

export default function Layout({ children }) {
  return <html lang="en" className={`${latin.variable} ${deva.variable}`}><body>{children}</body></html>;
}
