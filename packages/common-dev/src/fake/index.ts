import { asDid, type Did } from "@atproto/did";
import { AtUri } from "@atproto/syntax";
import { faker } from "@faker-js/faker/locale/en";
import { CID } from "multiformats/cid";
import * as raw from "multiformats/codecs/raw";
import { create } from "multiformats/hashes/digest";
import { sha256 } from "multiformats/hashes/sha2";

export const fakeDid = (): Did =>
  asDid(
    `did:plc:${faker.string.alphanumeric({ length: 24, casing: "lower" })}`,
  );

export const fakeHandle = () => faker.internet.domainName();

export const fakeCid = () => {
  const randomData = new Uint8Array(32);
  crypto.getRandomValues(randomData);

  return CID.create(1, raw.code, create(sha256.code, randomData)).toString();
};

export const fakeAtUri = ({
  did,
  collection,
  rkey = faker.string.alphanumeric({ length: 13, casing: "lower" }),
}: {
  did?: string;
  collection: string;
  rkey?: string;
}) => AtUri.make(did ?? fakeDid(), collection, rkey);

export const fakeText = () => faker.lorem.sentence();

export const fakeDate = () => faker.date.recent();
