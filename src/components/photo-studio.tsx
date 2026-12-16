import { useEffect, useId, useState, type ChangeEvent, type FormEvent } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ImagePlus, LoaderCircle, Sparkles, Upload } from "lucide-react";

import { Button } from "@/components/ui/button";
import { suggestPhotoDesign } from "@/lib/photo-design.functions";

type SuggestionStyle = "custom-design" | "outfit-match";

interface PhotoSelection {
  previewUrl: string;
  dataUrl: string;
  name: string;
}

async function prepareImage(file: File) {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  const context = canvas.getContext("2d");
  if (!context) throw new Error("This photo could not be opened.");
  context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();

  const jpeg = await new Promise<Blob>((resolve, reject) => {
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error("This photo could not be prepared."))), "image/jpeg", 0.8);
  });
  return await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => (typeof reader.result === "string" ? resolve(reader.result) : reject(new Error("This photo could not be read.")));
    reader.onerror = () => reject(new Error("This photo could not be read."));
    reader.readAsDataURL(jpeg);
  });
}

function PhotoIdeaCard({
  style,
  eyebrow,
  title,
  description,
  uploadLabel,
  notePlaceholder,
  submitLabel,
}: {
  style: SuggestionStyle;
  eyebrow: string;
  title: string;
  description: string;
  uploadLabel: string;
  notePlaceholder: string;
  submitLabel: string;
}) {
  const inputId = useId();
  const generate = useServerFn(suggestPhotoDesign);
  const mutation = useMutation({ mutationFn: generate });
  const [photo, setPhoto] = useState<PhotoSelection | null>(null);
  const [notes, setNotes] = useState("");
  const [uploadError, setUploadError] = useState<string | null>(null);

  useEffect(() => () => {
    if (photo?.previewUrl) URL.revokeObjectURL(photo.previewUrl);
  }, [photo]);

  const handlePhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.currentTarget.files?.[0];
    if (!file) return;
    mutation.reset();
    setUploadError(null);
    if (!file.type.startsWith("image/") || file.size > 8_000_000) {
      setUploadError("Choose a JPG, PNG, or WebP photo under 8 MB.");
      return;
    }
    try {
      const dataUrl = await prepareImage(file);
      setPhoto({ previewUrl: URL.createObjectURL(file), dataUrl, name: file.name });
    } catch {
      setUploadError("This photo could not be opened. Please choose another one.");
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!photo) {
      setUploadError("Choose a photo first.");
      return;
    }
    setUploadError(null);
    mutation.mutate({ data: { style, imageDataUrl: photo.dataUrl, notes } });
  };

  return (
    <article className="photo-card">
      <div className="photo-card__topline"><span>{eyebrow}</span><Sparkles aria-hidden="true" /></div>
      <h3>{title}</h3>
      <p className="photo-card__description">{description}</p>
      <form className="photo-form" onSubmit={handleSubmit}>
        <label className={`photo-dropzone${photo ? " photo-dropzone--selected" : ""}`} htmlFor={inputId}>
          {photo ? (
            <>
              <img src={photo.previewUrl} alt="Your selected inspiration" width={112} height={112} />
              <span className="photo-dropzone__text"><strong>Photo ready</strong><small>{photo.name}</small></span>
              <ImagePlus aria-hidden="true" />
            </>
          ) : (
            <>
              <span className="photo-dropzone__icon"><Upload aria-hidden="true" /></span>
              <span className="photo-dropzone__text"><strong>{uploadLabel}</strong><small>JPG, PNG or WebP · up to 8 MB</small></span>
              <ImagePlus aria-hidden="true" />
            </>
          )}
          <input id={inputId} type="file" accept="image/jpeg,image/png,image/webp" onChange={(event) => void handlePhoto(event)} />
        </label>
        <label className="photo-form__notes" htmlFor={`${inputId}-notes`}>Anything else we should know? <span>Optional</span></label>
        <textarea
          id={`${inputId}-notes`}
          value={notes}
          onChange={(event) => setNotes(event.currentTarget.value.slice(0, 500))}
          maxLength={500}
          placeholder={notePlaceholder}
          rows={2}
        />
        <Button className="photo-submit" type="submit" disabled={!photo || mutation.isPending}>
          {mutation.isPending ? <><LoaderCircle className="spin" aria-hidden="true" /> Finding your ideas…</> : <>{submitLabel}<Sparkles aria-hidden="true" /></>}
        </Button>
      </form>
      <p className="photo-privacy">Your image is sent to AI for this suggestion only; Mokkashi does not store it.</p>
      {uploadError && <p className="photo-message photo-message--error" role="alert">{uploadError}</p>}
      {mutation.data && !mutation.data.ok && <p className="photo-message photo-message--error" role="alert">{mutation.data.message}</p>}
      {mutation.error && <p className="photo-message photo-message--error" role="alert">We couldn’t create suggestions just now. Your photo is still here to retry.</p>}
      {mutation.data?.ok && (
        <div className="photo-result" aria-live="polite">
          <p className="photo-result__title">Your Mokkashi inspiration</p>
          <p>{mutation.data.text}</p>
        </div>
      )}
    </article>
  );
}

export function PhotoStudio() {
  return (
    <section className="design-studio section-wrap" id="design-studio" aria-labelledby="studio-heading">
      <div className="section-heading section-heading--center">
        <p className="eyebrow">A little help from a good eye</p>
        <h2 id="studio-heading">Made personal, <em>like you.</em></h2>
        <p>Bring us a piece you love, or the outfit you’re dressing for. We’ll find a direction together.</p>
      </div>
      <div className="photo-studio__grid">
        <PhotoIdeaCard
          style="custom-design"
          eyebrow="01 · Your idea, made yours"
          title="Start with a jewellery photo"
          description="Share a piece that inspires you. Get thoughtful directions for a fresh, made-for-you design."
          uploadLabel="Choose an inspiration photo"
          notePlaceholder="A color, occasion, or detail you’d love to keep…"
          submitLabel="Explore a custom design"
        />
        <PhotoIdeaCard
          style="outfit-match"
          eyebrow="02 · The finishing touch"
          title="Style it with your outfit"
          description="Add a photo of what you’re wearing and get Indian jewellery pairings chosen to complement it."
          uploadLabel="Choose an outfit photo"
          notePlaceholder="Where are you wearing it? Any style you love?"
          submitLabel="Find my pairing"
        />
      </div>
    </section>
  );
}