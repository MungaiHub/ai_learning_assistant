import { useCallback, useEffect, useState } from 'react';
import {
    ArrowLeft,
    Brain,
    ChevronLeft,
    ChevronRight,
    Plus,
    Sparkles,
    Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';
import moment from 'moment';

import flashcardService from '../../services/flashcardService';
import aiService from '../../services/aiService';
import Spinner from '../common/Spinner';
import Button from '../common/Button';
import Flashcard from './Flashcard';

const FlashcardManager = ({ documentId }) => {
    const [flashcardSets, setFlashcardSets] = useState([]);
    const [selectedSet, setSelectedSet] = useState(null);
    const [loading, setLoading] = useState(true);
    const [generating, setGenerating] = useState(false);
    const [currentCardIndex, setCurrentCardIndex] = useState(0);

    const fetchFlashcardSets = useCallback(async () => {
        setLoading(true);
        try {
            const response = await flashcardService.getFlashcardsForDocument(documentId);
            setFlashcardSets(Array.isArray(response?.data) ? response.data : []);
        } catch (error) {
            toast.error(error.message || 'Failed to fetch flashcard sets. Please try again later.');
            console.error('Error fetching flashcard sets:', error);
        } finally {
            setLoading(false);
        }
    }, [documentId]);

    useEffect(() => {
        fetchFlashcardSets();
    }, [fetchFlashcardSets]);

    const handleGenerateFlashcards = async () => {
        setGenerating(true);
        try {
            await aiService.generateFlashcards(documentId);
            toast.success('Flashcards generated successfully!');
            await fetchFlashcardSets();
        } catch (error) {
            toast.error(error.message || 'Failed to generate flashcards. Please try again later.');
            console.error('Error generating flashcards:', error);
        } finally {
            setGenerating(false);
        }
    };

    const handleReview = async (index) => {
        const currentCard = selectedSet?.cards?.[index];
        if (!currentCard) return;

        try {
            await flashcardService.reviewFlashcard(currentCard._id, index);
        } catch (error) {
            toast.error(error.message || 'Failed to review flashcard. Please try again later.');
            console.error('Error reviewing flashcard:', error);
        }
    };

    const handleNextCard = () => {
        if (!selectedSet?.cards?.length) return;
        handleReview(currentCardIndex);
        setCurrentCardIndex((index) => (index + 1) % selectedSet.cards.length);
    };

    const handlePrevCard = () => {
        if (!selectedSet?.cards?.length) return;
        handleReview(currentCardIndex);
        setCurrentCardIndex((index) => (index - 1 + selectedSet.cards.length) % selectedSet.cards.length);
    };

    const handleToggleStar = async (cardId) => {
        try {
            await flashcardService.toggleStar(cardId);
            const updatedSets = flashcardSets.map((set) => ({
                ...set,
                cards: set.cards.map((card) =>
                    card._id === cardId ? { ...card, isStarred: !card.isStarred } : card
                ),
            }));
            setFlashcardSets(updatedSets);
            setSelectedSet(updatedSets.find((set) => set._id === selectedSet?._id) || null);
            toast.success('Flashcard star status updated successfully!');
        } catch (error) {
            toast.error(error.message || 'Failed to update flashcard.');
            console.error('Error toggling flashcard star:', error);
        }
    };

    const handleDeleteSet = async (set) => {
        if (!window.confirm('Delete this flashcard set?')) return;

        try {
            await flashcardService.deleteFlashcardSet(set._id);
            if (selectedSet?._id === set._id) {
                setSelectedSet(null);
            }
            toast.success('Flashcard set deleted successfully!');
            await fetchFlashcardSets();
        } catch (error) {
            toast.error(error.message || 'Failed to delete flashcard set.');
            console.error('Error deleting flashcard set:', error);
        }
    };

    const handleSelectedSet = (set) => {
        setSelectedSet(set);
        setCurrentCardIndex(0);
    };

    const renderFlashcardViewer = () => {
        const cards = selectedSet?.cards || [];
        const currentCard = cards[currentCardIndex];

        if (!currentCard) {
            return (
                <div className="space-y-6">
                    <Button onClick={() => setSelectedSet(null)} variant="secondary">
                        <ArrowLeft className="h-4 w-4" />
                        Back to Sets
                    </Button>
                    <p className="text-center text-slate-500">This set does not contain any cards.</p>
                </div>
            );
        }

        return (
            <div className="space-y-8">
                <Button onClick={() => setSelectedSet(null)} variant="secondary" className="mb-4">
                    <ArrowLeft className="h-4 w-4" />
                    Back to Sets
                </Button>

                <div className="flex flex-col items-center space-y-8">
                    <div className="w-full max-w-2xl">
                        <Flashcard flashcard={currentCard} onToggleStar={handleToggleStar} />
                    </div>
                    <div className="flex items-center gap-6">
                        <button
                            type="button"
                            onClick={handlePrevCard}
                            disabled={cards.length <= 1}
                            className="group flex h-11 items-center gap-2 rounded-xl bg-slate-100 px-5 text-sm font-medium text-slate-700 transition-all duration-200 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            <ChevronLeft className="h-4 w-4 transition-transform duration-200 group-hover:-translate-x-0.5" />
                            Previous
                        </button>
                        <div className="rounded-lg border border-slate-200 bg-slate-50 px-4 py-2">
                            <span className="text-sm font-semibold text-slate-700">
                                {currentCardIndex + 1}
                                <span className="font-normal text-slate-400"> / </span>
                                {cards.length}
                            </span>
                        </div>
                        <button
                            type="button"
                            onClick={handleNextCard}
                            disabled={cards.length <= 1}
                            className="group flex h-11 items-center gap-2 rounded-xl bg-slate-100 px-5 text-sm font-medium text-slate-700 transition-all duration-200 hover:bg-slate-200 disabled:cursor-not-allowed disabled:opacity-40"
                        >
                            Next
                            <ChevronRight className="h-4 w-4 transition-transform duration-200 group-hover:translate-x-0.5" />
                        </button>
                    </div>
                </div>
            </div>
        );
    };

    const renderSetList = () => {
        if (loading) {
            return (
                <div className="flex items-center justify-center py-20">
                    <Spinner />
                </div>
            );
        }

        return (
            <div className="space-y-6">
                <div className="flex items-center justify-between gap-4">
                    <div>
                        <h3 className="text-lg font-semibold text-slate-900">Your Flashcard Sets</h3>
                        <p className="mt-1 text-sm text-slate-500">
                            {flashcardSets.length} {flashcardSets.length === 1 ? 'set' : 'sets'} available.
                        </p>
                    </div>
                    <Button onClick={handleGenerateFlashcards} disabled={generating}>
                        {generating ? (
                            <>
                                <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                                Generating...
                            </>
                        ) : (
                            <>
                                <Plus className="h-4 w-4" strokeWidth={2.5} />
                                Generate New Set
                            </>
                        )}
                    </Button>
                </div>

                {flashcardSets.length === 0 ? (
                    <p className="rounded-xl border border-dashed border-slate-300 p-8 text-center text-slate-500">
                        No flashcard sets yet. Generate a set to get started.
                    </p>
                ) : (
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                        {flashcardSets.map((set) => {
                            const cards = Array.isArray(set.cards) ? set.cards : [];
                            return (
                                <div
                                    key={set._id}
                                    className="group relative rounded-2xl border border-slate-200 bg-white/80 p-6 transition-all duration-200 hover:border-emerald-300 hover:shadow-lg hover:shadow-emerald-500/10"
                                >
                                    <button
                                        type="button"
                                        onClick={() => handleDeleteSet(set)}
                                        aria-label="Delete flashcard set"
                                        className="absolute right-4 top-4 rounded-lg p-2 text-slate-400 opacity-0 transition-all duration-200 hover:bg-rose-50 hover:text-rose-500 group-hover:opacity-100 focus:opacity-100"
                                    >
                                        <Trash2 className="h-4 w-4" strokeWidth={2} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={() => handleSelectedSet(set)}
                                        className="w-full cursor-pointer text-left"
                                    >
                                        <div className="mb-4 inline-flex h-12 w-12 items-center justify-center rounded-xl bg-linear-to-br from-emerald-100 to-teal-100">
                                            <Brain className="h-6 w-6 text-emerald-600" strokeWidth={2} />
                                        </div>
                                        <h4 className="mb-1 font-semibold text-slate-900">
                                            {set.documentId?.title || 'Flashcard Set'}
                                        </h4>
                                        <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                                            {set.createdAt ? `Created ${moment(set.createdAt).format('MMMM D, YYYY')}` : 'Recently created'}
                                        </p>
                                        <p className="mt-4 border-t border-slate-100 pt-3 text-sm font-semibold text-emerald-700">
                                            {cards.length} {cards.length === 1 ? 'card' : 'cards'}
                                        </p>
                                    </button>
                                </div>
                            );
                        })}
                    </div>
                )}
            </div>
        );
    };

    return (
        <div className="rounded-3xl border border-slate-200/60 bg-white/80 p-8 shadow-xl shadow-slate-200/50 backdrop-blur-xl">
            {selectedSet ? renderFlashcardViewer() : renderSetList()}
        </div>
    );
};

export default FlashcardManager;
