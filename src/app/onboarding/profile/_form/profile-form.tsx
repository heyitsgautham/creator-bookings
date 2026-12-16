"use client";

import { unstable_rethrow } from "next/navigation";
import { useEffect, useId, useRef, useState, useTransition, type FormEvent } from "react";
import { AVATAR_HEADER_BYTES, checkAvatarFile } from "@/domain/avatar-file";
import { checkUsername, normaliseUsername, type UsernameCheck } from "@/domain/username";
import { websiteUrl } from "@/domain/website";
import { Button } from "@/ui/button";
import { cx } from "@/ui/cx";
import { TextField } from "@/ui/text-field";
import { checkUsernameAvailability, submitProfile, type CompleteProfileResult, type UsernameCheckResult } from "../actions";
import { AvatarPicker, type PhotoProblem } from "./avatar-picker";
import { CropDialog } from "./crop-dialog";
import { fileHead } from "./crop-image";
import { UsernameField } from "./username-field";

type Availability = { kind: "unknown" } | { kind: "available" } | { kind: "taken"; suggestions: string[] };

const TAKEN = "This username is already taken.";
const AVAILABILITY_DELAY_MS = 350;

function formatProblem(check: Extract<UsernameCheck, { ok: false }>): string {
  switch (check.reason) {
    case "too-short":
      return "Use at least 3 characters.";
    case "too-long":
      return "Use 30 characters or fewer.";
    case "invalid":
      return "Start with a letter or number, and don't end with a dot.";
    default: {
      const exhaustive: never = check.reason;
      return exhaustive;
    }
  }
}

/**
 * Profile completion (3f). Continue enables once the names and username are filled. A missing photo, a taken
 * username or a bad file each show their own frame, and the saved photo turns Continue purple (PRO-002).
 */
export function ProfileForm({ initialPhoto }: { initialPhoto: string | null }) {
  const problemId = useId();
  const [firstName, setFirstName] = useState("");
  const [lastName, setLastName] = useState("");
  const [username, setUsername] = useState("");
  const [usernameProblem, setUsernameProblem] = useState<string | null>(null);
  const [availability, setAvailability] = useState<Availability>({ kind: "unknown" });
  const [photo, setPhoto] = useState<string | null>(initialPhoto);
  const [photoProblem, setPhotoProblem] = useState<PhotoProblem | null>(null);
  const [cropSource, setCropSource] = useState<string | null>(null);
  const [formProblem, setFormProblem] = useState<string | null>(null);
  const [submitting, startSubmit] = useTransition();
  const availabilityTimer = useRef<number | undefined>(undefined);
  const availabilityRequest = useRef(0);

  // Object URLs keep the photo in memory until revoked, so each one is released once it is replaced.
  useEffect(() => {
    if (photo === null || !photo.startsWith("blob:")) return;
    return () => URL.revokeObjectURL(photo);
  }, [photo]);
  useEffect(() => {
    if (cropSource === null) return;
    return () => URL.revokeObjectURL(cropSource);
  }, [cropSource]);

  function lookUp(next: string) {
    window.clearTimeout(availabilityTimer.current);
    setAvailability({ kind: "unknown" });
    if (!checkUsername(next).ok) return;
    const request = ++availabilityRequest.current;
    availabilityTimer.current = window.setTimeout(async () => {
      let result: UsernameCheckResult;
      try {
        result = await checkUsernameAvailability({ username: next, firstName, lastName });
      } catch {
        // Offline, the live check stays quiet; Continue asks the server again anyway.
        return;
      }
      if (request !== availabilityRequest.current || result.kind === "invalid") return;
      setAvailability(result);
    }, AVAILABILITY_DELAY_MS);
  }

  function changeUsername(value: string) {
    const next = normaliseUsername(value);
    setUsername(next);
    setUsernameProblem(null);
    lookUp(next);
  }

  async function pickFile(file: File) {
    const check = checkAvatarFile({ head: await fileHead(file, AVATAR_HEADER_BYTES), size: file.size });
    if (!check.ok) {
      setPhotoProblem(check.reason);
      return;
    }
    setPhotoProblem(null);
    setCropSource(URL.createObjectURL(file));
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (photo === null) return setPhotoProblem("missing");
    const check = checkUsername(username);
    if (!check.ok) return setUsernameProblem(formatProblem(check));
    if (availability.kind === "taken") return;
    setFormProblem(null);
    startSubmit(async () => {
      let result: CompleteProfileResult;
      try {
        result = await submitProfile({ firstName, lastName, username });
      } catch (error) {
        unstable_rethrow(error);
        setFormProblem("Your profile wasn't saved. Check your connection and try again.");
        return;
      }
      switch (result.kind) {
        case "photo-missing":
          setPhoto(null);
          setPhotoProblem("missing");
          return;
        case "username-taken":
          setAvailability({ kind: "taken", suggestions: result.suggestions });
          return;
        case "invalid":
          setFormProblem("Check your name and username, then try again.");
          return;
        default: {
          const exhaustive: never = result;
          return exhaustive;
        }
      }
    });
  }

  const filled = firstName.trim() !== "" && lastName.trim() !== "" && username !== "";
  const taken = availability.kind === "taken";

  return (
    <>
      <form noValidate onSubmit={submit} className="flex flex-col items-center gap-6">
        <AvatarPicker photo={photo} problem={photoProblem} problemId={problemId} onFile={(file) => void pickFile(file)} />
        <div className="grid w-full grid-cols-2 gap-3">
          <TextField
            label="First Name"
            typeface="inter"
            gap={6}
            placeholder="First name"
            autoComplete="given-name"
            maxLength={50}
            value={firstName}
            onChange={(event) => setFirstName(event.target.value)}
          />
          <TextField
            label="Last Name"
            typeface="inter"
            gap={6}
            placeholder="Last name"
            autoComplete="family-name"
            maxLength={50}
            value={lastName}
            onChange={(event) => setLastName(event.target.value)}
          />
        </div>
        <UsernameField
          value={username}
          onChange={changeUsername}
          onBlur={() => {
            const check = checkUsername(username);
            if (username !== "" && !check.ok) setUsernameProblem(formatProblem(check));
          }}
          error={usernameProblem ?? (taken ? TAKEN : null)}
          suggestions={usernameProblem === null && availability.kind === "taken" ? availability.suggestions : []}
        />
        <p className="max-w-full truncate font-inter text-12 leading-[14.5px] text-ink-subtle">
          {websiteUrl(username === "" ? "username" : username)}
        </p>
        {formProblem === null ? null : (
          <p role="alert" className="-my-2 font-inter text-12 leading-[14.5px] text-error">
            {formProblem}
          </p>
        )}
        <Button
          type="submit"
          size="lg"
          typeface="inter"
          fullWidth
          variant={photo !== null && photoProblem === null ? "purple" : "primary"}
          disabled={!filled || photoProblem !== null}
          loading={submitting}
          className={cx(photoProblem !== null && "disabled:bg-ink-faint! disabled:text-white!")}
        >
          Continue
        </Button>
      </form>
      <CropDialog
        source={cropSource}
        onCancel={() => setCropSource(null)}
        onSaved={(blob) => {
          setPhoto(URL.createObjectURL(blob));
          setPhotoProblem(null);
          setCropSource(null);
        }}
      />
    </>
  );
}
