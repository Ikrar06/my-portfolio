/** Who he is, in his own words, and what he works with (grouped as in the CV). */

import type { Locale } from '@/i18n/routing'

type Localized = Record<Locale, string>

export type SkillGroup = { id: string; label: string; items: readonly string[] }

const BIO: Record<Locale, readonly string[]> = {
  en: [
    "I'm Ikrar, an AI engineer in my final year of Informatics Engineering at Hasanuddin University in Makassar. I like the whole job: cleaning the data, training and evaluating the model, serving it, and building the product people actually touch.",
    'My work runs from fine-tuned transformers and retrieval systems to computer vision, reinforcement learning and data mining on tens of millions of records. I report what a model gets wrong as carefully as what it gets right.',
    "I've been designing since my first year of high school and led creative teams before engineering took over, which is why I care how a system reads as much as how it runs.",
  ],
  id: [
    'Saya Ikrar, AI engineer di tahun terakhir Teknik Informatika, Universitas Hasanuddin, Makassar. Saya menikmati seluruh pekerjaannya: membersihkan data, melatih dan mengevaluasi model, menyajikannya, lalu membangun produk yang benar-benar dipakai orang.',
    'Pekerjaan saya membentang dari fine-tuning transformer dan sistem retrieval hingga computer vision, reinforcement learning, dan data mining pada puluhan juta data. Saya melaporkan kesalahan model seteliti keberhasilannya.',
    'Saya sudah mendesain sejak kelas 10 SMA dan sempat memimpin tim kreatif sebelum fokus ke engineering. Karena itu saya peduli pada cara sebuah sistem terbaca, bukan hanya cara ia berjalan.',
  ],
}

const SKILLS: ReadonlyArray<{ id: string; label: Localized; items: readonly string[] }> = [
  {
    id: 'languages',
    label: { en: 'Languages', id: 'Bahasa pemrograman' },
    items: ['Python', 'SQL', 'TypeScript', 'JavaScript', 'Java', 'C++', 'Dart'],
  },
  {
    id: 'ml',
    label: { en: 'Machine learning', id: 'Machine learning' },
    items: ['PyTorch', 'TensorFlow', 'Scikit-learn', 'Hugging Face Transformers', 'NLTK', 'Fine-tuning'],
  },
  {
    id: 'llm',
    label: { en: 'LLM systems', id: 'Sistem LLM' },
    items: ['vLLM', 'LlamaIndex', 'Qdrant', 'Embeddings and reranking', 'Llama Guard', 'OCR (Tesseract, PyMuPDF)'],
  },
  {
    id: 'data',
    label: { en: 'Data', id: 'Data' },
    items: ['Pandas', 'NumPy', 'Polars', 'Matplotlib', 'Seaborn', 'Jupyter'],
  },
  {
    id: 'backend',
    label: { en: 'Backend and databases', id: 'Backend dan database' },
    items: ['FastAPI', 'Flask', 'Node.js', 'Express', 'PostgreSQL', 'MySQL', 'Redis', 'Supabase', 'Firebase'],
  },
  {
    id: 'apps',
    label: { en: 'Web and apps', id: 'Web dan aplikasi' },
    items: ['Next.js', 'React', 'Flutter', 'HTML and CSS'],
  },
  {
    id: 'tools',
    label: { en: 'Tools and platforms', id: 'Alat dan platform' },
    items: ['Git', 'Docker', 'Linux', 'Nginx', 'Vercel', 'Railway'],
  },
]

export function getAbout(locale: Locale): { bio: readonly string[]; skills: readonly SkillGroup[] } {
  return {
    bio: BIO[locale],
    skills: SKILLS.map((group) => ({ id: group.id, label: group.label[locale], items: group.items })),
  }
}
