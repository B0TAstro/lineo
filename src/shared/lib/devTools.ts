/**
 * The developer tools in every build, release included, up to v1.0.0: the live ball tracking on
 * the camera image (Infos), the test videos in the replay, what the voice hears. They help set
 * the detection on a real court with a release build, and are shown in the v1.0 presentation.
 * The tracking's figures (`BallHud`) are not among them: dev builds only, never in front of an
 * audience. At v1.0.1 this becomes `__DEV__` again (or goes): players never see them.
 */
export const DEV_TOOLS = true;
