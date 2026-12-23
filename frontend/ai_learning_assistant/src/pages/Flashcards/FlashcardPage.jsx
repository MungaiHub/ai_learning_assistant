import { useState, useEffect, useCallback } from 'react';
import { useParams, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Plus,
  ChevronLeft,
  ChevronRight,
  Trash2,
} from 'lucide-react';
import toast from 'react-hot-toast';

import flashcardService from '../../services/flashcardService';
import aiService from '../../services/aiService';
import PageHeader from '../../componenets/common/PageHeader';
import Spinner from '../../componenets/common/Spinner';
import EmptyState from '../../componenets/common/EmptyState';
import Button from '../../componenets/common/Button';
import Modal from '../../componenets/common/modal';
import Flashcard from '../../componenets/flashcards/Flashcard';

const FlashcardPage = () => {
  const { id: documentId } = useParams();
  const [flashcardSets, setFlashcardSets] = useState([]);
  const [flashcards, setFlashcards] = useState([]);
  const [currentCardIndex, setCurrentCardIndex] = useState(0);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [isDeletingModalOpen, setIsDeletingModalOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const fetchFlashcards = useCallback(async () => {
    if (!documentId) return;
    setLoading(true);
    try {
      const response = await flashcardService.getFlashcardsForDocument(documentId);
      const sets = Array.isArray(response?.data) ? response.data : [];
      setFlashcardSets(sets);
      setFlashcards(sets[0]?.cards || []);
      setCurrentCardIndex(0);
    } catch (error) {
      console.error('Error fetching flashcards:', error);
      toast.error('Failed to fetch flashcards');
    } finally {
      setLoading(false);
    }
  }, [documentId]);

  useEffect(() => {
    let isMounted = true;

    const loadFlashcards = async () => {
      if (!documentId) {
        setLoading(false);
        return;
      }
      try {
        const response = await flashcardService.getFlashcardsForDocument(documentId);
        if (isMounted) {
          const sets = Array.isArray(response?.data) ? response.data : [];
          setFlashcardSets(sets);
          setFlashcards(sets[0]?.cards || []);
        }
      } catch (error) {
        console.error('Error fetching flashcards:', error);
        if (isMounted) {
          toast.error('Failed to fetch flashcards');
        }
      } finally {
        if (isMounted) {
          setLoading(false);
        }
      }
    };

    loadFlashcards();

    return () => {
      isMounted = false;
    };
  }, [documentId]);

  const handleGenerateFlashcards = async () => {
    setGenerating(true);
    try {
      await aiService.generateFlashcards(documentId);
      toast.success('Flashcards generated successfully');
      await fetchFlashcards();
    } catch (error) {
      console.error('Error generating flashcards:', error);
      toast.error('Failed to generate flashcards');
    } finally {
      setGenerating(false);
    }
  };

  const handleReview = async (index) => {
    const currentCard = flashcards[index];
    if (!currentCard) return;

    try {
      await flashcardService.reviewFlashcard(currentCard._id, index);
    } catch (error) {
      console.error('Error reviewing flashcard:', error);
      toast.error('Failed to review flashcard');
    }
  };

  const handleNextCard = () => {
    if (flashcards.length === 0) return;
    handleReview(currentCardIndex);
    setCurrentCardIndex((prevIndex) => (prevIndex + 1) % flashcards.length);
  };

  const handlePrevCard = () => {
    if (flashcards.length === 0) return;
    handleReview(currentCardIndex);
    setCurrentCardIndex((prevIndex) => (prevIndex - 1 + flashcards.length) % flashcards.length);
  };

  const handleToggleStar = async (cardId) => {
    try {
      await flashcardService.toggleStar(cardId);
      setFlashcards((prevFlashcards) =>
        prevFlashcards.map((card) =>
          card._id === cardId ? { ...card, isStarred: !card.isStarred } : card
        )
      );
      toast.success('Flashcard starred status updated successfully');
    } catch (error) {
      console.error('Error toggling star:', error);
      toast.error('Failed to toggle star');
    }
  };

  const handleDeleteFlashcardSet = async () => {
    const currentSetId = flashcardSets[0]?._id;
    if (!currentSetId) return;

    setDeleting(true);
    try {
      await flashcardService.deleteFlashcardSet(currentSetId);
      toast.success('Flashcard set deleted successfully');
      setIsDeletingModalOpen(false);
      await fetchFlashcards();
    } catch (error) {
      console.error('Error deleting flashcard set:', error);
      toast.error('Failed to delete flashcard set');
    } finally {
      setDeleting(false);
    }
  };

  const renderFlashcardContent = () => {
    if (loading) {
      return <Spinner />;
    }

    if (flashcards.length === 0) {
      return (
        <EmptyState
          title="No Flashcards Found"
          description="You haven't generated any flashcards yet. Click the 'Generate Flashcards' button to create your first set."
        />
      );
    }

    const currentCard = flashcards[currentCardIndex];

    return (
      <div className="flex flex-col items-center space-y-6">
        <div className="w-full max-w-md">
          <Flashcard flashcard={currentCard} onToggleStar={handleToggleStar} />
        </div>
        <div className="flex items-center gap-4">
          <Button
            variant="secondary"
            onClick={handlePrevCard}
            disabled={flashcards.length <= 1}
          >
            <ChevronLeft className="w-4 h-4" strokeWidth={2} />
            Previous
          </Button>
          <span className="text-sm text-neutral-600">
            {currentCardIndex + 1} / {flashcards.length}
          </span>
          <Button
            variant="secondary"
            onClick={handleNextCard}
            disabled={flashcards.length <= 1}
          >
            Next
            <ChevronRight className="w-4 h-4" strokeWidth={2} />
          </Button>
        </div>
      </div>
    );
  };

  return (
    <div>
      <div className="mb-4">
        <Link
          to={`/documents/${documentId}`}
          className="inline-flex items-center gap-2 text-sm text-neutral-600 hover:text-neutral-900 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" strokeWidth={2} />
          Back to Document
        </Link>
      </div>

      <PageHeader title="Flashcards">
        <div className="flex gap-2">
          {!loading &&
            (flashcards.length > 0 ? (
              <Button
                variant="danger"
                onClick={() => setIsDeletingModalOpen(true)}
                disabled={deleting}
              >
                <Trash2 className="w-4 h-4" strokeWidth={2} />
                Delete Flashcard Set
              </Button>
            ) : (
              <Button
                onClick={handleGenerateFlashcards}
                disabled={generating}
              >
                {generating ? (
                  <Spinner />
                ) : (
                  <>
                    <Plus className="w-4 h-4" strokeWidth={2} />
                    Generate Flashcards
                  </>
                )}
              </Button>
            ))}
        </div>
      </PageHeader>

      {renderFlashcardContent()}

      <Modal
        isOpen={isDeletingModalOpen}
        onClose={() => setIsDeletingModalOpen(false)}
        title="Confirm Delete Flashcard Set"
      >
        <div className="space-y-4">
          <p className="text-sm text-neutral-600">
            Are you sure you want to delete all flashcards for this document?
            This action cannot be undone.
          </p>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              variant="secondary"
              type="button"
              onClick={() => setIsDeletingModalOpen(false)}
              disabled={deleting}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              onClick={handleDeleteFlashcardSet}
              disabled={deleting}
            >
              {deleting ? 'Deleting...' : 'Delete'}
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};

export default FlashcardPage;
