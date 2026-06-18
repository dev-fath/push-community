#!/usr/bin/env python3
"""Add iOS dev/prod build configurations, schemes, and Firebase plist copy phase."""

from __future__ import annotations

import re
import uuid
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
PBX = ROOT / "app/ios/Runner.xcodeproj/project.pbxproj"
SCHEMES_DIR = ROOT / "app/ios/Runner.xcodeproj/xcshareddata/xcschemes"


def uid() -> str:
    return uuid.uuid4().hex[:24].upper()


def dup_block(text: str, old_name: str, new_name: str) -> tuple[str, dict[str, str]]:
    """Duplicate XCBuildConfiguration blocks named old_name -> new_name."""
    mapping: dict[str, str] = {}
    pattern = re.compile(
        rf"(\t\t)([A-F0-9]{{24}}) /\* {re.escape(old_name)} \*/ = \{{\n"
        rf"\t\t\tisa = XCBuildConfiguration;\n"
        rf"((?:\t\t\t.*\n)*?)"
        rf"\t\t\tname = {re.escape(old_name)};\n"
        rf"\t\t\}};",
        re.MULTILINE,
    )

    def repl(match: re.Match[str]) -> str:
        old_id = match.group(2)
        new_id = uid()
        mapping[old_id] = new_id
        body = match.group(3)
        return (
            f"{match.group(1)}{old_id} /* {old_name} */ = {{\n"
            f"\t\t\tisa = XCBuildConfiguration;\n"
            f"{body}"
            f"\t\t\tname = {old_name};\n"
            f"\t\t}};\n"
            f"{match.group(1)}{new_id} /* {new_name} */ = {{\n"
            f"\t\t\tisa = XCBuildConfiguration;\n"
            f"{body}"
            f"\t\t\tname = {new_name};\n"
            f"\t\t}};"
        )

    return pattern.sub(repl, text, count=0), mapping


def set_bundle_id(text: str, config_name: str, bundle_id: str) -> str:
    pattern = re.compile(
        rf"(\t\t[A-F0-9]{{24}} /\* {re.escape(config_name)} \*/ = \{{\n"
        rf"\t\t\tisa = XCBuildConfiguration;\n"
        rf"(?:\t\t\t.*\n)*?"
        rf"\t\t\tname = {re.escape(config_name)};\n"
        rf"\t\t\}};)",
        re.MULTILINE,
    )

    def repl(match: re.Match[str]) -> str:
        block = match.group(1)
        if "PRODUCT_BUNDLE_IDENTIFIER" in block:
            block = re.sub(
                r"PRODUCT_BUNDLE_IDENTIFIER = .*?;",
                f"PRODUCT_BUNDLE_IDENTIFIER = {bundle_id};",
                block,
            )
        return block

    return pattern.sub(repl, text)


def append_configs_to_lists(text: str, suffix: str) -> str:
    for base in ("Debug", "Release", "Profile"):
        new_name = f"{base}-{suffix}"
        list_pattern = re.compile(
            r"(buildConfigurations = \(\n(?:\t\t\t\t[A-F0-9]{24} /\* .*? \*/,\n)+)",
            re.MULTILINE,
        )
        # Append once per list occurrence if missing
        if f"/* {new_name} */" in text:
            continue

        def add_if_needed(match: re.Match[str]) -> str:
            chunk = match.group(1)
            if f"/* {new_name} */" in chunk:
                return chunk
            # find id for new_name block
            id_match = re.search(
                rf"([A-F0-9]{{24}}) /\* {re.escape(new_name)} \*/ =",
                text,
            )
            if not id_match:
                return chunk
            return chunk + f"\t\t\t\t{id_match.group(1)} /* {new_name} */,\n"

        text = list_pattern.sub(add_if_needed, text, count=3)
    return text


def ensure_copy_phase(text: str) -> str:
    if "Copy GoogleService-Info.plist" in text:
        return text

    phase_id = uid()
    file_ref_id = uid()
    build_file_id = uid()

    file_ref = (
        f"\t\t{file_ref_id} /* GoogleService-Info.plist */ = "
        f"{{isa = PBXFileReference; lastKnownFileType = text.plist.xml; "
        f"path = \"GoogleService-Info.plist\"; sourceTree = \"<group>\"; }};\n"
    )
    text = text.replace(
        "/* End PBXFileReference section */",
        file_ref + "/* End PBXFileReference section */",
    )

    text = text.replace(
        "\t\t\t74858FAD1ED2DC5600515810 /* Runner-Bridging-Header.h */,\n",
        "\t\t\t74858FAD1ED2DC5600515810 /* Runner-Bridging-Header.h */,\n"
        f"\t\t\t{file_ref_id} /* GoogleService-Info.plist */,\n",
    )

    build_file = (
        f"\t\t{build_file_id} /* GoogleService-Info.plist in Resources */ = "
        f"{{isa = PBXBuildFile; fileRef = {file_ref_id} /* GoogleService-Info.plist */; }};\n"
    )
    text = text.replace(
        "/* End PBXBuildFile section */",
        build_file + "/* End PBXBuildFile section */",
    )

    text = text.replace(
        "\t\t\t97C146FC1CF9000F007C117D /* Main.storyboard in Resources */,\n",
        f"\t\t\t{build_file_id} /* GoogleService-Info.plist in Resources */,\n"
        "\t\t\t97C146FC1CF9000F007C117D /* Main.storyboard in Resources */,\n",
    )

    phase = f"""
\t\t{phase_id} /* Copy GoogleService-Info.plist */ = {{
\t\t\tisa = PBXShellScriptBuildPhase;
\t\t\talwaysOutOfDate = 1;
\t\t\tbuildActionMask = 2147483647;
\t\t\tfiles = (
\t\t\t);
\t\t\tinputPaths = (
\t\t\t);
\t\t\tname = "Copy GoogleService-Info.plist";
\t\t\toutputPaths = (
\t\t\t\t"$(SRCROOT)/Runner/GoogleService-Info.plist",
\t\t\t);
\t\t\trunOnlyForDeploymentPostprocessing = 0;
\t\t\tshellPath = /bin/sh;
\t\t\tshellScript = "/bin/sh \\"$SRCROOT/Runner/copy_google_service_info.sh\\"\\n";
\t\t}};
"""
    text = text.replace(
        "/* End PBXShellScriptBuildPhase section */",
        phase + "\t/* End PBXShellScriptBuildPhase section */",
    )

    text = text.replace(
        "buildPhases = (\n\t\t\t\t9740EEB61CF901F6004384FC /* Run Script */,",
        "buildPhases = (\n\t\t\t\t9740EEB61CF901F6004384FC /* Run Script */,\n"
        f"\t\t\t\t{phase_id} /* Copy GoogleService-Info.plist */,",
    )
    return text


def bump_ios_target(text: str) -> str:
    return text.replace("IPHONEOS_DEPLOYMENT_TARGET = 13.0;", "IPHONEOS_DEPLOYMENT_TARGET = 16.0;")


def write_scheme(name: str, debug_config: str) -> None:
    runner_scheme = SCHEMES_DIR / "Runner.xcscheme"
    content = runner_scheme.read_text()
    scheme = content.replace('buildConfiguration = "Debug"', f'buildConfiguration = "{debug_config}"')
    scheme = scheme.replace('buildConfiguration = "Release"', f'buildConfiguration = "Release-{name}"')
    scheme = scheme.replace('buildConfiguration = "Profile"', f'buildConfiguration = "Profile-{name}"')
    scheme = scheme.replace("<Scheme", f'<Scheme\n   name = "{name}"', 1)
    (SCHEMES_DIR / f"{name}.xcscheme").write_text(scheme)


def main() -> None:
    text = PBX.read_text()

    if "Debug-dev" not in text:
        for base in ("Debug", "Release", "Profile"):
            text, _ = dup_block(text, base, f"{base}-dev")
            text, _ = dup_block(text, base, f"{base}-prod")
        text = append_configs_to_lists(text, "dev")
        text = append_configs_to_lists(text, "prod")

    text = set_bundle_id(text, "Debug-dev", "com.pushcommunity.app.dev")
    text = set_bundle_id(text, "Release-dev", "com.pushcommunity.app.dev")
    text = set_bundle_id(text, "Profile-dev", "com.pushcommunity.app.dev")
    text = set_bundle_id(text, "Debug-prod", "com.pushcommunity.app")
    text = set_bundle_id(text, "Release-prod", "com.pushcommunity.app")
    text = set_bundle_id(text, "Profile-prod", "com.pushcommunity.app")
    text = set_bundle_id(text, "Debug", "com.pushcommunity.app")
    text = set_bundle_id(text, "Release", "com.pushcommunity.app")
    text = set_bundle_id(text, "Profile", "com.pushcommunity.app")

    text = bump_ios_target(text)
    text = ensure_copy_phase(text)

    PBX.write_text(text)

    write_scheme("dev", "Debug-dev")
    write_scheme("prod", "Debug-prod")

    print("iOS flavor setup complete: dev/prod schemes + Firebase copy phase")


if __name__ == "__main__":
    main()
