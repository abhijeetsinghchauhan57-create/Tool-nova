import React, { useState, useEffect } from 'react';
import { ALL_TOOLS } from '../data/toolsData';
import { DynamicIcon } from './DynamicIcon';
import { Star, Share2, Shield, Info, ArrowLeft, ChevronRight, HelpCircle } from 'lucide-react';
import { useToast } from './Toast';
import { toggleFavorite, getFavorites } from '../lib/supabase';

// PDF Tools
import { 
  CompressPdfTool, 
  PdfToImageTool, 
  MergePdfTool, 
  SplitPdfTool, 
  RotatePdfTool, 
  PdfToTextTool, 
  ImagesToPdfTool, 
  PdfMetadataTool 
} from './tools/PdfToolsComponents';

// Document Translator
import { DocumentTranslatorTool } from './tools/DocumentTranslatorTool';

// Image Tools
import { 
  ImageCompressorTool, 
  ImageResizerTool, 
  JpgToPngTool,
  PngToJpgTool,
  WebpConverterTool,
  ImageCropperTool,
  ImageRotatorTool,
  ImageQualityOptimizerTool,
  PassportPhotoMakerTool,
  ImageDimensionCheckerTool
} from './tools/ImageToolsComponents';

// Text Tools
import { 
  WordCounterTool, 
  CharacterCounterTool,
  SentenceCounterTool,
  LineCounterTool,
  CaseConverterTool, 
  RemoveDuplicateLinesTool, 
  TextCleanerTool,
  TextFormatterTool,
  FindAndReplaceTool,
  LoremIpsumGeneratorTool 
} from './tools/TextToolsComponents';

// Calculators
import { 
  PercentageCalculatorTool, 
  AgeCalculatorTool, 
  GstCalculatorTool, 
  EmiCalculatorTool, 
  DiscountCalculatorTool,
  ProfitLossCalculatorTool,
  SimpleInterestCalculatorTool,
  CompoundInterestCalculatorTool,
  BmiCalculatorTool,
  DateDifferenceCalculatorTool,
  TimeCalculatorTool,
  UnitConverterTool
} from './tools/CalculatorsComponents';

// Student Tools
import { 
  CgpaCalculatorTool, 
  GpaCalculatorTool,
  StudentPercentageCalculatorTool,
  StudyTimetableGeneratorTool,
  QuizGeneratorTool, 
  StudentNotesFormatterTool,
  AssignmentPlannerTool,
  ExamCountdownTool,
  GradeCalculatorTool
} from './tools/StudentToolsComponents';
import { ResumeBuilderTool } from './tools/ResumeBuilderTool';

// QR Tools
import { 
  QrCodeGeneratorTool,
  WifiQrGeneratorTool,
  UrlQrGeneratorTool,
  TextQrGeneratorTool,
  EmailQrGeneratorTool,
  PhoneQrGeneratorTool
} from './tools/QrToolsComponents';

interface ToolPageDispatcherProps {
  slug: string;
  onNavigate: (route: string) => void;
}

export const ToolPageDispatcher: React.FC<ToolPageDispatcherProps> = ({ slug, onNavigate }) => {
  const tool = ALL_TOOLS.find((t) => t.slug === slug);
  const [isFav, setIsFav] = useState<boolean>(false);
  const { showToast } = useToast();

  useEffect(() => {
    setIsFav(getFavorites().includes(slug));
  }, [slug]);

  if (!tool) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="text-3xl font-extrabold text-slate-800">Oops! Tool Not Found</h1>
        <p className="text-slate-600">The requested online tool standard could not be located.</p>
        <button
          onClick={() => onNavigate('/tools')}
          className="px-6 py-2.5 bg-indigo-600 text-white font-semibold rounded-xl"
        >
          Explore All Tools
        </button>
      </div>
    );
  }

  const handleToggleFav = () => {
    const updatedFav = toggleFavorite(slug);
    setIsFav(updatedFav);
    showToast(updatedFav ? 'Added tool to your favorites!' : 'Removed tool from favorites.', 'info');
  };

  const handleShare = () => {
    if (navigator.share) {
      navigator.share({
        title: tool.name,
        text: tool.description,
        url: window.location.href,
      });
    } else {
      navigator.clipboard.writeText(window.location.href);
      showToast('Tool link copied to clipboard!', 'success');
    }
  };

  const relatedTools = ALL_TOOLS.filter((t) => t.category === tool.category && t.slug !== tool.slug).slice(0, 3);

  const renderToolBody = () => {
    switch (tool.slug) {
      // --- PDF TOOLS ---
      case 'compress-pdf':
        return <CompressPdfTool />;
      case 'pdf-to-jpg':
      case 'pdf-to-image':
        return <PdfToImageTool />;
      case 'merge-pdf':
        return <MergePdfTool />;
      case 'split-pdf':
      case 'pdf-page-extractor':
        return <SplitPdfTool />;
      case 'rotate-pdf':
        return <RotatePdfTool />;
      case 'pdf-to-text':
        return <PdfToTextTool />;
      case 'jpg-to-pdf':
      case 'images-to-pdf':
        return <ImagesToPdfTool />;
      case 'pdf-metadata-viewer':
        return <PdfMetadataTool />;
      case 'document-translator':
        return <DocumentTranslatorTool />;

      // --- IMAGE TOOLS ---
      case 'image-compressor':
        return <ImageCompressorTool />;
      case 'image-resizer':
        return <ImageResizerTool />;
      case 'jpg-to-png':
        return <JpgToPngTool />;
      case 'png-to-jpg':
        return <PngToJpgTool />;
      case 'webp-converter':
        return <WebpConverterTool />;
      case 'image-cropper':
        return <ImageCropperTool />;
      case 'image-rotator':
        return <ImageRotatorTool />;
      case 'image-quality-optimizer':
        return <ImageQualityOptimizerTool />;
      case 'passport-photo-maker':
        return <PassportPhotoMakerTool />;
      case 'image-dimension-checker':
        return <ImageDimensionCheckerTool />;

      // --- TEXT TOOLS ---
      case 'word-counter':
        return <WordCounterTool />;
      case 'character-counter':
        return <CharacterCounterTool />;
      case 'sentence-counter':
        return <SentenceCounterTool />;
      case 'line-counter':
        return <LineCounterTool />;
      case 'case-converter':
        return <CaseConverterTool />;
      case 'remove-duplicate-lines':
        return <RemoveDuplicateLinesTool />;
      case 'text-cleaner':
        return <TextCleanerTool />;
      case 'text-formatter':
        return <TextFormatterTool />;
      case 'find-and-replace':
        return <FindAndReplaceTool />;
      case 'lorem-ipsum-generator':
        return <LoremIpsumGeneratorTool />;

      // --- CALCULATORS ---
      case 'percentage-calculator':
        return <PercentageCalculatorTool />;
      case 'age-calculator':
        return <AgeCalculatorTool />;
      case 'gst-calculator':
        return <GstCalculatorTool />;
      case 'emi-calculator':
        return <EmiCalculatorTool />;
      case 'discount-calculator':
        return <DiscountCalculatorTool />;
      case 'profit-loss-calculator':
        return <ProfitLossCalculatorTool />;
      case 'simple-interest-calculator':
        return <SimpleInterestCalculatorTool />;
      case 'compound-interest-calculator':
        return <CompoundInterestCalculatorTool />;
      case 'bmi-calculator':
        return <BmiCalculatorTool />;
      case 'date-difference-calculator':
        return <DateDifferenceCalculatorTool />;
      case 'time-calculator':
        return <TimeCalculatorTool />;
      case 'unit-converter':
        return <UnitConverterTool />;

      // --- STUDENT TOOLS ---
      case 'cgpa-calculator':
        return <CgpaCalculatorTool />;
      case 'gpa-calculator':
        return <GpaCalculatorTool />;
      case 'student-percentage-calculator':
        return <StudentPercentageCalculatorTool />;
      case 'study-timetable-generator':
        return <StudyTimetableGeneratorTool />;
      case 'quiz-generator':
        return <QuizGeneratorTool />;
      case 'notes-formatter':
        return <StudentNotesFormatterTool />;
      case 'resume-builder':
        return <ResumeBuilderTool />;
      case 'assignment-planner':
        return <AssignmentPlannerTool />;
      case 'exam-countdown':
        return <ExamCountdownTool />;
      case 'grade-calculator':
        return <GradeCalculatorTool />;

      // --- QR TOOLS ---
      case 'qr-code-generator':
        return <QrCodeGeneratorTool />;
      case 'wifi-qr-generator':
        return <WifiQrGeneratorTool />;
      case 'url-qr-generator':
        return <UrlQrGeneratorTool />;
      case 'text-qr-generator':
        return <TextQrGeneratorTool />;
      case 'email-qr-generator':
        return <EmailQrGeneratorTool />;
      case 'phone-qr-generator':
        return <PhoneQrGeneratorTool />;

      default:
        return <CompressPdfTool />;
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 space-y-8">
      {/* BREADCRUMBS & TOP BAR */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b pb-4">
        <nav className="flex items-center gap-2 text-xs font-semibold text-slate-500">
          <button onClick={() => onNavigate('/')} className="hover:text-indigo-600">Home</button>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <button onClick={() => onNavigate('/tools')} className="hover:text-indigo-600">Tools</button>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-slate-800">{tool.categoryName}</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
          <span className="text-indigo-600 font-bold">{tool.name}</span>
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={handleToggleFav}
            className={`p-2 rounded-xl border text-xs font-semibold flex items-center gap-1.5 transition-all ${
              isFav ? 'bg-amber-50 border-amber-300 text-amber-700' : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            <Star className={`w-4 h-4 ${isFav ? 'fill-amber-500 text-amber-500' : ''}`} />
            {isFav ? 'Favorited' : 'Favorite'}
          </button>

          <button
            onClick={handleShare}
            className="p-2 bg-white border border-slate-200 hover:bg-slate-50 text-slate-600 rounded-xl text-xs font-semibold flex items-center gap-1.5"
          >
            <Share2 className="w-4 h-4" />
            Share
          </button>
        </div>
      </div>

      {/* HEADER SECTION */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-sm flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-indigo-50 border border-indigo-100 text-indigo-700 text-xs font-bold uppercase tracking-wider">
            <DynamicIcon name={tool.iconName} className="w-3.5 h-3.5" />
            {tool.categoryName}
          </div>
          <h1 className="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">{tool.name}</h1>
          <p className="text-slate-600 text-sm max-w-2xl leading-relaxed">{tool.description}</p>
        </div>

        <div className="flex items-center gap-4 text-xs font-medium text-slate-500 bg-slate-50 p-4 rounded-2xl border border-slate-200/60 w-full md:w-auto">
          <div className="flex items-center gap-1.5">
            <Shield className="w-4 h-4 text-emerald-600" />
            <span>100% Private</span>
          </div>
          <div className="h-4 w-px bg-slate-300" />
          <div className="flex items-center gap-1.5">
            <Info className="w-4 h-4 text-indigo-600" />
            <span>No File Limits</span>
          </div>
        </div>
      </div>

      {/* MAIN TOOL COMPONENT WORKSPACE */}
      <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200/80 shadow-sm">
        {renderToolBody()}
      </div>

      {/* RELATED TOOLS */}
      {relatedTools.length > 0 && (
        <div className="space-y-4 pt-6">
          <h3 className="font-bold text-slate-800 text-lg">More {tool.categoryName}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {relatedTools.map((rt) => (
              <button
                key={rt.id}
                onClick={() => onNavigate(`/tools/${rt.slug}`)}
                className="bg-white p-4 rounded-2xl border border-slate-200 hover:border-indigo-400 hover:shadow-md transition-all text-left flex items-start gap-3"
              >
                <div className="p-2.5 bg-indigo-50 text-indigo-600 rounded-xl">
                  <DynamicIcon name={rt.iconName} className="w-5 h-5" />
                </div>
                <div>
                  <p className="font-bold text-slate-800 text-sm">{rt.name}</p>
                  <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{rt.description}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};
