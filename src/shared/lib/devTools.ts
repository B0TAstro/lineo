/**
 * The developer tools in every build, release included, until v1.0: the live ball tracking on
 * the camera image (Infos), the test videos in the replay, what the voice hears. They help set
 * the detection on a real court, with a release build. The tracking's figures (`BallHud`) are
 * not among them: dev builds only, never in front of an audience. At v1.0 this becomes `__DEV__`
 * again (or goes): players never see them.
 */
export const DEV_TOOLS = true;
