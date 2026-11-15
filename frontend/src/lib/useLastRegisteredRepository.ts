"use client";

import { useEffect, useState } from "react";
import { getLastRegisteredRepository, type RegisteredRepository } from "@/lib/api";

export interface LastRegisteredRepositoryState {
  repository: RegisteredRepository | null;
  loading: boolean;
  error: string | null;
}

export function useLastRegisteredRepository(): LastRegisteredRepositoryState {
  const [repository, setRepository] = useState<RegisteredRepository | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const response = await getLastRegisteredRepository();
        if (active) {
          const registeredRepository = response.repository;
          const cachedGraph = window.localStorage.getItem("coderag-latest-graph");
          if (registeredRepository && cachedGraph) {
            try {
              const cachedRegistration = JSON.parse(cachedGraph)?.registration;
              if (cachedRegistration?.repository_id !== registeredRepository.repository_id) {
                window.localStorage.removeItem("coderag-latest-graph");
                window.localStorage.setItem(
                  "epilyse-repository-id",
                  registeredRepository.repository_id,
                );
              }
            } catch {
              window.localStorage.removeItem("coderag-latest-graph");
            }
          }
          setRepository(response.repository);
        }
      } catch (requestError) {
        if (active) {
          setError(
            requestError instanceof Error
              ? requestError.message
              : "The registered repository could not be loaded.",
          );
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    void load();
    window.addEventListener("epilyse:repository-updated", load);
    return () => {
      active = false;
      window.removeEventListener("epilyse:repository-updated", load);
    };
  }, []);

  return { repository, loading, error };
}
