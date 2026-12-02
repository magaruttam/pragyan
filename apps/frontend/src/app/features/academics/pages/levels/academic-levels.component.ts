import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import {
  LucideArrowRight,
  LucideBookOpen,
  LucideCheckCircle2,
  LucideGraduationCap,
  LucideTarget,
  LucideUsers,
} from '@lucide/angular';
import { LanguageService } from '../../../../core/services/language.service';
import { ActionLinkComponent } from '../../../../shared/components/action-link/action-link.component';
import { EyebrowComponent } from '../../../../shared/components/eyebrow/eyebrow.component';

interface AcademicLevelDetail {
  id: string;
  step: string;
  title: string;
  grades: string;
  image: string;
  alt: string;
  shortDescription: string;
  highlights: string[];
  introduction: string;
  objectives: string[];
  teachingApproach: string;
  learningAreas: string[];
  studentActivities: string;
  learningOutcomes: string;
  highlight?: boolean;
}

@Component({
  selector: 'app-academic-levels',
  standalone: true,
  imports: [
    EyebrowComponent,
    ActionLinkComponent,
    LucideArrowRight,
    LucideBookOpen,
    LucideCheckCircle2,
    LucideGraduationCap,
    LucideTarget,
    LucideUsers,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './academic-levels.component.html',
})
export class AcademicLevelsComponent {
  protected readonly lang = inject(LanguageService);

  protected readonly levels = computed<AcademicLevelDetail[]>(() => [
    {
      id: 'early-childhood',
      step: '01',
      title: this.lang.pick('Early Childhood Education', 'प्रारम्भिक बाल्यकाल शिक्षा'),
      grades: this.lang.pick('Nursery, LKG and UKG', 'नर्सरी, एलकेजी र युकेजी'),
      image: '/assets/images/early-learning.webp',
      alt: this.lang.pick(
        'Teacher guiding young learners in early childhood classroom',
        'प्रारम्भिक बाल्यकाल कक्षाकोठामा साना सिकारुहरूलाई मार्गदर्शन गर्दै शिक्षक',
      ),
      shortDescription: this.lang.pick(
        'Our early childhood program provides a warm, playful and nurturing environment where young learners begin their educational journey. Through interactive activities, storytelling, creative expression and play-based learning, children develop communication, social interaction, confidence and essential early learning skills.',
        'हाम्रो प्रारम्भिक बाल्यकाल कार्यक्रमले साना सिकारुहरूले आफ्नो शैक्षिक यात्रा सुरु गर्ने न्यानो, रमाइलो र हेरचाहपूर्ण वातावरण प्रदान गर्दछ। अन्तरक्रियात्मक गतिविधि, कथावाचन, सिर्जनात्मक अभिव्यक्ति र खेल-आधारित सिकाइमार्फत बालबालिकाले सञ्चार, सामाजिक अन्तरक्रिया, आत्मविश्वास र आवश्यक प्रारम्भिक सिकाइ सीप विकास गर्दछन्।',
      ),
      highlights: [
        this.lang.pick('Play-based learning', 'खेल-आधारित सिकाइ'),
        this.lang.pick('Language and communication', 'भाषा र सञ्चार'),
        this.lang.pick('Creative activities', 'सिर्जनात्मक गतिविधि'),
        this.lang.pick('Social and emotional development', 'सामाजिक र भावनात्मक विकास'),
      ],
      introduction: this.lang.pick(
        'Designed for young learners taking their first steps into school life, our Early Childhood program creates a joyful, safe, and welcoming classroom where curiosity is encouraged every day.',
        'विद्यालय जीवनमा पहिलो पाइला चाल्दै गरेका साना सिकारुहरूका लागि तयार गरिएको हाम्रो प्रारम्भिक बाल्यकाल कार्यक्रमले रमाइलो, सुरक्षित र स्वागतयोग्य कक्षाकोठा सिर्जना गर्दछ जहाँ हरेक दिन जिज्ञासालाई प्रोत्साहन गरिन्छ।',
      ),
      objectives: [
        this.lang.pick(
          'Build comfort, curiosity, and positive routines in a school setting',
          'विद्यालयको वातावरणमा सहजता, जिज्ञासा र सकारात्मक दिनचर्या निर्माण गर्ने',
        ),
        this.lang.pick(
          'Develop early listening, speaking, and pre-reading skills',
          'प्रारम्भिक सुन्ने, बोल्ने र पूर्व-पठन सीप विकास गर्ने',
        ),
        this.lang.pick(
          'Strengthen fine and gross motor coordination through hands-on play',
          'व्यावहारिक खेलमार्फत सूक्ष्म र स्थूल शारीरिक समन्वय बलियो बनाउने',
        ),
      ],
      teachingApproach: this.lang.pick(
        'Play-based, activity-centered guidance with storytelling, songs, guided exploration, and caring individual attention.',
        'कथावाचन, गीत, निर्देशित खोज र व्यक्तिगत हेरचाहसहितको खेल-आधारित र गतिविधि-केन्द्रित मार्गदर्शन।',
      ),
      learningAreas: [
        this.lang.pick('Early language & phonics', 'प्रारम्भिक भाषा र ध्वनि विज्ञान'),
        this.lang.pick('Pre-math & number sense', 'पूर्व-गणित र संख्या ज्ञान'),
        this.lang.pick('Art, music & movement', 'कला, संगीत र शारीरिक गतिविधि'),
        this.lang.pick('Social habits & motor skills', 'सामाजिक बानी र गतिक सीप'),
      ],
      studentActivities: this.lang.pick(
        'Story circles, drawing and painting, building blocks, group games, and guided outdoor play.',
        'कथा सत्र, चित्रकला, बिल्डिङ ब्लक, सामूहिक खेल र निर्देशित बाहिरी खेल।',
      ),
      learningOutcomes: this.lang.pick(
        'Children develop confidence, friendly social skills, curiosity, and readiness for primary school learning.',
        'बालबालिकाले आत्मविश्वास, मैत्रीपूर्ण सामाजिक सीप, जिज्ञासा र प्राथमिक विद्यालय सिकाइको तयारी विकास गर्दछन्।',
      ),
    },
    {
      id: 'primary',
      step: '02',
      title: this.lang.pick('Primary Level', 'प्राथमिक तह'),
      grades: this.lang.pick('Grades 1–5', 'कक्षा १–५'),
      image: '/assets/images/classroom.webp',
      alt: this.lang.pick(
        'Primary students learning together in classroom',
        'कक्षाकोठामा सँगै सिकिरहेका प्राथमिक तहका विद्यार्थीहरू',
      ),
      shortDescription: this.lang.pick(
        'Our primary education program focuses on developing essential academic skills and a genuine interest in learning. Students strengthen their understanding of core subjects while engaging in creative activities, classroom discussions, practical learning and collaborative experiences.',
        'हाम्रो प्राथमिक शिक्षा कार्यक्रमले आवश्यक शैक्षिक सीप र सिकाइप्रति वास्तविक रुचि विकास गर्नमा ध्यान केन्द्रित गर्दछ। विद्यार्थीहरूले सिर्जनात्मक गतिविधि, कक्षाकोठा छलफल, व्यावहारिक सिकाइ र सहकार्यात्मक अनुभवहरूमा संलग्न हुँदै मुख्य विषयहरूको बुझाइ सुदृढ गर्दछन्।',
      ),
      highlights: [
        this.lang.pick('Literacy and numeracy development', 'साक्षरता र गणनात्मक विकास'),
        this.lang.pick('Core subject learning', 'मुख्य विषयको सिकाइ'),
        this.lang.pick('Creative and practical activities', 'सिर्जनात्मक र व्यावहारिक गतिविधि'),
        this.lang.pick('Confidence and learning habits', 'आत्मविश्वास र सिकाइ बानी'),
      ],
      introduction: this.lang.pick(
        'The Primary Level builds strong academic foundations while keeping learning interactive and enjoyable so students develop steady study habits and curiosity.',
        'प्राथमिक तहले सिकाइलाई अन्तरक्रियात्मक र रमाइलो राख्दै बलियो शैक्षिक आधार निर्माण गर्दछ, जसले विद्यार्थीहरूमा नियमित अध्ययन बानी र जिज्ञासा विकास गर्दछ।',
      ),
      objectives: [
        this.lang.pick(
          'Strengthen reading comprehension, writing, and numeracy skills',
          'पठन बुझाइ, लेखन र गणनात्मक सीप सुदृढ गर्ने',
        ),
        this.lang.pick(
          'Encourage curiosity, questioning, and clear expression in class',
          'कक्षामा जिज्ञासा, प्रश्न सोध्ने बानी र स्पष्ट अभिव्यक्तिलाई प्रोत्साहन गर्ने',
        ),
        this.lang.pick(
          'Foster teamwork, discipline, and positive everyday learning habits',
          'सामूहिक कार्य, अनुशासन र दैनिक सकारात्मक सिकाइ बानीको विकास गर्ने',
        ),
      ],
      teachingApproach: this.lang.pick(
        'Structured classroom instruction combined with interactive discussions, visual aids, and hands-on activities.',
        'अन्तरक्रियात्मक छलफल, दृश्य सामग्री र व्यावहारिक गतिविधिहरूसहितको व्यवस्थित कक्षाकोठा शिक्षण।',
      ),
      learningAreas: [
        this.lang.pick('English & Nepali languages', 'अंग्रेजी र नेपाली भाषा'),
        this.lang.pick('Mathematics & logical thinking', 'गणित र तार्किक सोच'),
        this.lang.pick('Science & our surroundings', 'विज्ञान र हाम्रो सेरोफेरो'),
        this.lang.pick('Social studies, arts & physical education', 'सामाजिक अध्ययन, कला र शारीरिक शिक्षा'),
      ],
      studentActivities: this.lang.pick(
        'Classroom presentations, creative writing, group projects, drawing, and outdoor games.',
        'कक्षाकोठा प्रस्तुतीकरण, सिर्जनात्मक लेखन, सामूहिक परियोजना, चित्रकला र बाहिरी खेलहरू।',
      ),
      learningOutcomes: this.lang.pick(
        'Students gain solid literacy and numeracy foundations, active classroom confidence, and a love for learning.',
        'विद्यार्थीहरूले बलियो साक्षरता र गणनात्मक आधार, सक्रिय कक्षाकोठा आत्मविश्वास र सिकाइप्रतिको प्रेम प्राप्त गर्दछन्।',
      ),
    },
    {
      id: 'lower-secondary',
      step: '03',
      title: this.lang.pick('Lower Secondary Level', 'निम्न माध्यमिक तह'),
      grades: this.lang.pick('Grades 6–8', 'कक्षा ६–८'),
      image: '/assets/images/learning-together.webp',
      alt: this.lang.pick(
        'Students collaborating on a practical classroom project',
        'व्यावहारिक कक्षाकोठा परियोजनामा सहकार्य गरिरहेका विद्यार्थीहरू',
      ),
      shortDescription: this.lang.pick(
        'At the lower secondary level, students explore subjects in greater depth and develop the ability to think independently, analyze information and solve problems. We encourage active participation, teamwork, practical understanding and responsible learning habits to support their academic and personal growth.',
        'निम्न माध्यमिक तहमा विद्यार्थीहरूले विषयहरूलाई अझ गहिराइमा अन्वेषण गर्दछन् र स्वतन्त्र रूपमा सोच्ने, जानकारी विश्लेषण गर्ने तथा समस्या समाधान गर्ने क्षमता विकास गर्दछन्। हामी शैक्षिक र व्यक्तिगत विकासका लागि सक्रिय सहभागिता, सामूहिक कार्य, व्यावहारिक बुझाइ र जिम्मेवार सिकाइ बानीलाई प्रोत्साहन गर्दछौं।',
      ),
      highlights: [
        this.lang.pick('Deeper subject understanding', 'गहिरो विषयगत बुझाइ'),
        this.lang.pick('Critical and analytical thinking', 'समालोचनात्मक र विश्लेषणात्मक सोच'),
        this.lang.pick('Project-based and collaborative learning', 'परियोजना-आधारित र सहकार्यात्मक सिकाइ'),
        this.lang.pick('Personal responsibility and leadership', 'व्यक्तिगत जिम्मेवारी र नेतृत्व'),
      ],
      introduction: this.lang.pick(
        'As learners transition into upper basic grades, our Lower Secondary program guides them toward deeper conceptual understanding, independent thinking, and teamwork.',
        'सिकारुहरू माथिल्लो आधारभूत कक्षामा प्रवेश गर्दा, हाम्रो निम्न माध्यमिक कार्यक्रमले उनीहरूलाई गहिरो अवधारणात्मक बुझाइ, स्वतन्त्र सोच र सामूहिक कार्यतर्फ मार्गदर्शन गर्दछ।',
      ),
      objectives: [
        this.lang.pick(
          'Deepen understanding across core academic subjects',
          'मुख्य शैक्षिक विषयहरूमा बुझाइ अझ गहिरो बनाउने',
        ),
        this.lang.pick(
          'Develop analytical reasoning, problem-solving, and research habits',
          'विश्लेषणात्मक तर्क, समस्या समाधान र अध्ययन-अनुसन्धान बानी विकास गर्ने',
        ),
        this.lang.pick(
          'Build personal responsibility, teamwork, and student leadership',
          'व्यक्तिगत जिम्मेवारी, सामूहिक कार्य र विद्यार्थी नेतृत्व निर्माण गर्ने',
        ),
      ],
      teachingApproach: this.lang.pick(
        'Concept-focused lessons paired with project-based tasks, practical demonstrations, and collaborative group work.',
        'परियोजना-आधारित कार्य, व्यावहारिक प्रदर्शन र सहकार्यात्मक समूह कार्यसहितको अवधारणा-केन्द्रित पाठ।',
      ),
      learningAreas: [
        this.lang.pick('Languages & communication', 'भाषा र सञ्चार'),
        this.lang.pick('Mathematics & problem solving', 'गणित र समस्या समाधान'),
        this.lang.pick('Science & practical inquiry', 'विज्ञान र व्यावहारिक खोज'),
        this.lang.pick('Social studies, computer & co-curricular learning', 'सामाजिक अध्ययन, कम्प्युटर र सह-पाठ्यक्रम सिकाइ'),
      ],
      studentActivities: this.lang.pick(
        'Model making, group projects, classroom discussions, sports, and club activities.',
        'मोडेल निर्माण, सामूहिक परियोजना, कक्षाकोठा छलफल, खेलकुद र क्लब गतिविधिहरू।',
      ),
      learningOutcomes: this.lang.pick(
        'Students become more independent, analytical learners prepared for the academic rigor of secondary school.',
        'विद्यार्थीहरू माध्यमिक विद्यालयको शैक्षिक गहिराइका लागि तयार, अझ आत्मनिर्भर र विश्लेषणात्मक सिकारु बन्दछन्।',
      ),
    },
    {
      id: 'secondary',
      step: '04',
      title: this.lang.pick('Secondary Level', 'माध्यमिक तह'),
      grades: this.lang.pick('Grades 9–10', 'कक्षा ९–१०'),
      image: '/assets/images/outdoor.webp',
      alt: this.lang.pick(
        'Secondary students engaged in practical learning',
        'व्यावहारिक सिकाइमा संलग्न माध्यमिक तहका विद्यार्थीहरू',
      ),
      shortDescription: this.lang.pick(
        'Our secondary education program helps students strengthen their academic knowledge, develop effective study habits and prepare for the Secondary Education Examination (SEE). With structured instruction, regular assessments, guidance and practical learning, students are encouraged to achieve their potential and approach their future with confidence.',
        'हाम्रो माध्यमिक शिक्षा कार्यक्रमले विद्यार्थीहरूलाई शैक्षिक ज्ञान सुदृढ गर्न, प्रभावकारी अध्ययन बानी विकास गर्न र माध्यमिक शिक्षा परीक्षा (SEE) का लागि तयार हुन मद्दत गर्दछ। व्यवस्थित शिक्षण, नियमित मूल्याङ्कन, मार्गदर्शन र व्यावहारिक सिकाइमार्फत विद्यार्थीहरूलाई आफ्नो क्षमता हासिल गर्न र आत्मविश्वासका साथ भविष्यतर्फ अघि बढ्न प्रोत्साहन गरिन्छ।',
      ),
      highlights: [
        this.lang.pick('SEE-focused academic preparation', 'एसईई (SEE)-केन्द्रित शैक्षिक तयारी'),
        this.lang.pick('Subject-specific learning', 'विषयगत सिकाइ'),
        this.lang.pick('Regular assessment and feedback', 'नियमित मूल्याङ्कन र प्रतिक्रिया'),
        this.lang.pick('Academic guidance and study skills', 'शैक्षिक मार्गदर्शन र अध्ययन सीप'),
      ],
      introduction: this.lang.pick(
        'Our Secondary Level supports students in Grades 9 and 10 through focused subject learning, disciplined study routines, and constructive guidance toward the Secondary Education Examination (SEE).',
        'हाम्रो माध्यमिक तहले कक्षा ९ र १० का विद्यार्थीहरूलाई केन्द्रित विषयगत सिकाइ, अनुशासित अध्ययन दिनचर्या र माध्यमिक शिक्षा परीक्षा (SEE) तर्फ रचनात्मक मार्गदर्शनमार्फत सहयोग गर्दछ।',
      ),
      objectives: [
        this.lang.pick(
          'Strengthen subject-specific mastery and exam readiness',
          'विषयगत दक्षता र परीक्षा तयारी सुदृढ गर्ने',
        ),
        this.lang.pick(
          'Develop effective time management, revision, and study skills',
          'प्रभावकारी समय व्यवस्थापन, पुनरावलोकन र अध्ययन सीप विकास गर्ने',
        ),
        this.lang.pick(
          'Provide regular assessment feedback and academic mentoring',
          'नियमित मूल्याङ्कन प्रतिक्रिया र शैक्षिक परामर्श प्रदान गर्ने',
        ),
      ],
      teachingApproach: this.lang.pick(
        'Structured subject teaching, practical application, regular practice assessments, and supportive teacher feedback.',
        'व्यवस्थित विषय शिक्षण, व्यावहारिक प्रयोग, नियमित अभ्यास मूल्याङ्कन र सहयोगी शिक्षक प्रतिक्रिया।',
      ),
      learningAreas: [
        this.lang.pick('Compulsory & optional secondary subjects', 'अनिवार्य र ऐच्छिक माध्यमिक विषयहरू'),
        this.lang.pick('Mathematics & science practicals', 'गणित र विज्ञान प्रयोगात्मक कार्य'),
        this.lang.pick('Language proficiency & writing skills', 'भाषिक दक्षता र लेखन सीप'),
        this.lang.pick('SEE preparation & guided revision', 'एसईई (SEE) तयारी र निर्देशित पुनरावलोकन'),
      ],
      studentActivities: this.lang.pick(
        'Practical lab and project work, academic revision sessions, leadership roles, and school events.',
        'प्रयोगात्मक ल्याब र परियोजना कार्य, शैक्षिक पुनरावलोकन सत्र, नेतृत्व भूमिका र विद्यालय कार्यक्रमहरू।',
      ),
      learningOutcomes: this.lang.pick(
        'Students build strong subject competence, exam confidence, and readiness for higher secondary education.',
        'विद्यार्थीहरूले बलियो विषयगत दक्षता, परीक्षा आत्मविश्वास र उच्च माध्यमिक शिक्षाको तयारी निर्माण गर्दछन्।',
      ),
      highlight: true,
    },
  ]);

  protected scrollToSection(id: string): void {
    if (typeof document === 'undefined') return;
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
}
