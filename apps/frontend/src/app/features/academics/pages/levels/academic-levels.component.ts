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
      grades: 'EL1 – EL2',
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
        'Children develop confidence, friendly social skills, curiosity, and readiness for Basic Level learning.',
        'बालबालिकाले आत्मविश्वास, मैत्रीपूर्ण सामाजिक सीप, जिज्ञासा र आधारभूत तहको सिकाइको तयारी विकास गर्दछन्।',
      ),
    },
    {
      id: 'basic-level',
      step: '02',
      title: this.lang.pick('Basic Level', 'आधारभूत तह'),
      grades: this.lang.pick('Class 1–8', 'कक्षा १–८'),
      image: '/assets/images/classroom.webp',
      alt: this.lang.pick(
        'Basic Level students learning together in classroom',
        'कक्षाकोठामा सँगै सिकिरहेका आधारभूत तहका विद्यार्थीहरू',
      ),
      shortDescription: this.lang.pick(
        'Our Basic Level program runs from Class 1 to 8. In the early grades, students build essential literacy, numeracy and a genuine interest in learning through creative activities, classroom discussions and practical work. In the upper grades, they explore subjects in greater depth and learn to think independently, analyze information and solve problems.',
        'हाम्रो आधारभूत तह कार्यक्रम कक्षा १ देखि ८ सम्म सञ्चालन हुन्छ। सुरुका कक्षाहरूमा विद्यार्थीहरूले सिर्जनात्मक गतिविधि, कक्षाकोठा छलफल र व्यावहारिक कार्यमार्फत आवश्यक साक्षरता, गणनात्मक सीप र सिकाइप्रति वास्तविक रुचि विकास गर्दछन्। माथिल्ला कक्षाहरूमा उनीहरूले विषयहरूलाई अझ गहिराइमा अन्वेषण गर्दै स्वतन्त्र रूपमा सोच्ने, जानकारी विश्लेषण गर्ने र समस्या समाधान गर्ने क्षमता विकास गर्दछन्।',
      ),
      highlights: [
        this.lang.pick('Literacy and numeracy development', 'साक्षरता र गणनात्मक विकास'),
        this.lang.pick('Deeper subject understanding', 'गहिरो विषयगत बुझाइ'),
        this.lang.pick('Critical and analytical thinking', 'समालोचनात्मक र विश्लेषणात्मक सोच'),
        this.lang.pick('Project-based and collaborative learning', 'परियोजना-आधारित र सहकार्यात्मक सिकाइ'),
      ],
      introduction: this.lang.pick(
        'The Basic Level builds strong academic foundations in the early grades and, as learners move toward Class 8, guides them to deeper conceptual understanding, independent thinking, and teamwork.',
        'आधारभूत तहले सुरुका कक्षाहरूमा बलियो शैक्षिक आधार निर्माण गर्दछ र सिकारुहरू कक्षा ८ तर्फ अघि बढ्दै जाँदा उनीहरूलाई गहिरो अवधारणात्मक बुझाइ, स्वतन्त्र सोच र सामूहिक कार्यतर्फ मार्गदर्शन गर्दछ।',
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
          'Develop analytical reasoning, problem-solving, and research habits',
          'विश्लेषणात्मक तर्क, समस्या समाधान र अध्ययन-अनुसन्धान बानी विकास गर्ने',
        ),
        this.lang.pick(
          'Build personal responsibility, teamwork, and student leadership',
          'व्यक्तिगत जिम्मेवारी, सामूहिक कार्य र विद्यार्थी नेतृत्व निर्माण गर्ने',
        ),
      ],
      teachingApproach: this.lang.pick(
        'Structured classroom instruction with interactive discussions, visual aids, and hands-on activities, moving toward concept-focused lessons and project-based group work in the upper grades.',
        'अन्तरक्रियात्मक छलफल, दृश्य सामग्री र व्यावहारिक गतिविधिसहितको व्यवस्थित कक्षाकोठा शिक्षण, जुन माथिल्ला कक्षाहरूमा अवधारणा-केन्द्रित पाठ र परियोजना-आधारित समूह कार्यतर्फ अघि बढ्छ।',
      ),
      learningAreas: [
        this.lang.pick('English & Nepali languages', 'अंग्रेजी र नेपाली भाषा'),
        this.lang.pick('Mathematics & problem solving', 'गणित र समस्या समाधान'),
        this.lang.pick('Science & practical inquiry', 'विज्ञान र व्यावहारिक खोज'),
        this.lang.pick('Social studies, computer, arts & physical education', 'सामाजिक अध्ययन, कम्प्युटर, कला र शारीरिक शिक्षा'),
      ],
      studentActivities: this.lang.pick(
        'Classroom presentations, creative writing, drawing, model making, group projects, sports, and club activities.',
        'कक्षाकोठा प्रस्तुतीकरण, सिर्जनात्मक लेखन, चित्रकला, मोडेल निर्माण, सामूहिक परियोजना, खेलकुद र क्लब गतिविधिहरू।',
      ),
      learningOutcomes: this.lang.pick(
        'Students gain solid literacy and numeracy foundations and grow into independent, analytical learners ready for secondary school.',
        'विद्यार्थीहरूले बलियो साक्षरता र गणनात्मक आधार प्राप्त गर्दै माध्यमिक विद्यालयका लागि तयार, आत्मनिर्भर र विश्लेषणात्मक सिकारु बन्दछन्।',
      ),
    },
    {
      id: 'secondary',
      step: '03',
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
